import { ref } from 'vue'
import { createEmploye, createSalaire, getEmployes, createPaiement } from '../services/dolibarr.service.js'
import { importZIP,uploadPhoto } from '../services/sqlite.service.js'

export function useImport() {
    const status = ref('idle')
    const message = ref('')
    const details = ref([])

    async function importCSVFiles(file1, file2, zipFile = null) {
        status.value = 'loading'
        message.value = 'Lecture des fichiers...'
        details.value = []

        try {
            const content1 = await readFile(file1)
            const content2 = await readFile(file2)

            // Récupérer les users existants pour éviter les doublons
            const existingUsers = await getEmployes()
            const existingLogins = new Set(existingUsers.map(u => u.login))

            let employesContent, salairesContent
            if (content1.startsWith('ref_employe')) {
                employesContent = content1; salairesContent = content2
            } else {
                employesContent = content2; salairesContent = content1
            }

            // 1. Importer les employés
            message.value = 'Import des employés...'
            const employes = parseCSV(employesContent)
            const refToDolibarrId = {}  // ref_employe → id Dolibarr
            const refToLogin = {}       // ref_employe → login (pour upload photo)

            for (const emp of employes) {
                try {
                    // Skip si le login existe déjà
                    if (existingLogins.has(emp.identifiant)) {
                        const existing = existingUsers.find(u => u.login === emp.identifiant)
                        refToDolibarrId[emp.ref_employe] = existing.id
                        refToLogin[emp.ref_employe] = emp.identifiant
                        details.value.push(`⚠ Employé ${emp.nom} déjà existant (id: ${existing.id})`)
                        continue
                    }

                    const payload = {
                        lastname: emp.nom,
                        firstname: '',
                        login: emp.identifiant,
                        password: emp.mdp,
                        gender: emp.genre === 'femme' ? 'woman' : 'man',
                        job: emp.poste ?? '',           // ← colonne poste → champ job Dolibarr
                        weeklyhours: emp.heure_travail_semaine ?? '',
                        entity: '1',
                        admin: 0
                    }
                    const result = await createEmploye(payload)
                    refToDolibarrId[emp.ref_employe] = result
                    refToLogin[emp.ref_employe] = emp.identifiant
                    details.value.push(`✓ Employé ${emp.nom} créé (id: ${result})`)
                    console.log(`✓ Employé ${emp.nom} créé (id: ${result})`)
                } catch (e) {
                    details.value.push(`✗ Employé ${emp.nom} : ${e.message}`)
                    console.log(`✗ Employé ${emp.nom} : ${e.message}`)
                }
            }

            // 2. Importer les salaires
            message.value = 'Import des salaires...'
            const salaires = parseCSV(salairesContent)

            for (const sal of salaires) {
                try {
                    const fkEmploye = refToDolibarrId[sal.ref_employe]
                    const payload = {
                        fk_user: fkEmploye,
                        label: `Salaire ${sal.date_debut} - ${sal.date_fin}`,
                        datesp: toTimestamp(sal.date_debut),
                        dateep: toTimestamp(sal.date_fin),
                        amount: parseFloat(sal.montant.replace(',', '.')),
                        paye: 0,
                        entity: 1
                    }
                    const salaireId = await createSalaire(payload)
                    details.value.push(`✓ Salaire ${sal.ref_salaire} créé (id: ${salaireId})`)

                    // Créer les paiements associés
                    const paiements = parsePaiements(sal.paiement)
                    for (const p of paiements) {
                        try {
                            await createPaiement(salaireId, {
                                date: p.date,       // timestamp Unix
                                amount: p.amount    // montant
                            })
                            details.value.push(`  ↳ Paiement ${p.amount} MGA créé`)
                        } catch (e) {
                            details.value.push(`  ↳ ✗ Paiement échoué : ${e.message}`)
                        }
                    }
                } catch (e) {
                    details.value.push(`✗ Salaire ${sal.ref_salaire} : ${e.message}`)
                }
            }

            // 3. Importer les photos si ZIP fourni
            if (zipFile) {
                message.value = 'Import des photos...'
                await importPhotos(zipFile, refToDolibarrId, refToLogin)

                // ← Créer le FormData avant d'envoyer
                const formData = new FormData()
                formData.append('file', zipFile)
                await importZIP(formData)
            }

            status.value = 'success'
            message.value = 'Import terminé.'

        } catch (e) {
            status.value = 'error'
            message.value = `Erreur : ${e.message}`
        }
    }

    async function importPhotos(zipFile, refToDolibarrId, refToLogin) {
        // Lire le ZIP en ArrayBuffer puis extraire chaque image
        const buffer = await zipFile.arrayBuffer()
        const { ZipReader, BlobReader, BlobWriter } = await import('https://cdn.jsdelivr.net/npm/@zip.js/zip.js/+esm')

        const reader = new ZipReader(new BlobReader(new Blob([buffer])))
        const entries = await reader.getEntries()

        for (const entry of entries) {
            if (entry.directory) continue
            const filename = entry.filename.split('/').pop() // ex: "1.png"
            const ref = filename.replace(/\.[^.]+$/, '')     // ex: "1"

            const dolibarrId = refToDolibarrId[ref]
            const login = refToLogin[ref]

            if (!dolibarrId || !login) {
                details.value.push(`⚠ Photo ${filename} : aucun employé trouvé pour ref ${ref}`)
                continue
            }

            // try {
            //     const blob = await entry.getData(new BlobWriter())
            //     const formData = new FormData()
            //     formData.append('file', blob, filename)
            //     formData.append('modulepart', 'userphoto')
            //     formData.append('ref', login)          // login de l'user Dolibarr
            //     formData.append('filename', filename)

            //     const res = await fetch('/api/dolibarr/documents/upload', {
            //         method: 'POST',
            //         body: formData
            //         // Pas de Content-Type — le navigateur gère le boundary multipart
            //     })

            //     if (!res.ok) throw new Error(`HTTP ${res.status}`)
            //     details.value.push(`✓ Photo ${filename} uploadée pour ${login}`)
            // } catch (e) {
            //     details.value.push(`✗ Photo ${filename} : ${e.message}`)
            // }
            try {
                const blob = await entry.getData(new BlobWriter())
                const formData = new FormData()
                formData.append('file', blob, filename)      // "1.png" — nom original CSV
                formData.append('refEmploye', ref)           // "1"
                formData.append('dolibarrId', String(dolibarrId))  // "8"

                await uploadPhoto(formData)
                details.value.push(`✓ Photo ${newFilename} stockée`)
            } catch (e) {
                details.value.push(`✗ Photo ${filename} : ${e.message}`)
            }
        }

        await reader.close()
    }

    function parseCSV(content) {
        const lines = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n')
        if (lines.length < 2) return []
        const headers = parseLine(lines[0])
        return lines.slice(1)
            .filter(l => l.trim())
            .map(l => {
                const cols = parseLine(l)
                return Object.fromEntries(headers.map((h, i) => [h.trim(), (cols[i] || '').trim()]))
            })
    }

    function parseLine(line) {
        const result = []
        let current = '', inQuotes = false, i = 0
        while (i < line.length) {
            const c = line[i]
            if (c === '"') {
                if (inQuotes && line[i + 1] === '"') { current += '"'; i += 2; continue }
                inQuotes = !inQuotes
            } else if (c === ',' && !inQuotes) {
                result.push(current); current = ''
            } else {
                current += c
            }
            i++
        }
        result.push(current)
        return result
    }

    function toTimestamp(dateStr) {
        if (!dateStr) return null
        const parts = dateStr.split('/')
        if (parts.length !== 3) return null
        let year = parseInt(parts[2])
        if (year < 100) year += 2000    // ← "26" → 2026
        const month = parseInt(parts[1]) - 1
        const day = parseInt(parts[0])
        return Math.floor(new Date(year, month, day).getTime() / 1000)
    }

    async function readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = e => resolve(e.target.result)
            reader.onerror = reject
            reader.readAsText(file, 'UTF-8')
        })
    }

    async function importZIPFile(file) {
        // ZIP traité dans importCSVFiles si fourni ensemble
        // Appel standalone si besoin
        await importPhotos(file, {}, {})
    }

    function parsePaiements(raw) {
        if (!raw) return []
        const result = []
        const regex = /\["([^"]+)",([0-9.,]+)\]/g
        let m
        while ((m = regex.exec(raw)) !== null) {
            result.push({
                date: toTimestamp(m[1]),   // ← doit convertir "08/03/26" en timestamp
                amount: parseFloat(m[2].replace(',', '.'))
            })
        }
        return result
    }

    return { status, message, details, importCSVFiles, importZIPFile }
}