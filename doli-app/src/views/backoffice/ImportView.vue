<template>
    <div class="import-page">
        <div class="page-header">
            <h1>Import de données</h1>
            <p class="page-subtitle">Importez les fichiers CSV et ZIP pour alimenter la base SQLite</p>
        </div>

        <!-- Section CSV -->
        <div class="card section-card">
            <div class="section-header">
                <span class="section-icon">📄</span>
                <div>
                    <h2>Fichiers CSV</h2>
                    <p class="section-desc">Importez les 2 fichiers CSV de données (série 3 - juin 2026)</p>
                </div>
            </div>

            <div class="file-inputs">
                <div class="file-group">
                    <label>Fichier CSV 1</label>
                    <div class="file-drop" :class="{ 'has-file': csv1 }" @click="$refs.csv1Input.click()">
                        <span v-if="!csv1">📂 Cliquer pour sélectionner</span>
                        <span v-else class="file-name">✓ {{ csv1.name }}</span>
                    </div>
                    <input ref="csv1Input" type="file" accept=".csv" @change="onCSV1Change" style="display:none" />
                    <!-- <button v-if="csv1" class="btn-ghost" @click="clearCSV">Effacer</button> -->
                </div>

                <div class="file-group">
                    <label>Fichier CSV 2</label>
                    <div class="file-drop" :class="{ 'has-file': csv2 }" @click="$refs.csv2Input.click()">
                        <span v-if="!csv2">📂 Cliquer pour sélectionner</span>
                        <span v-else class="file-name">✓ {{ csv2.name }}</span>
                    </div>
                    <input ref="csv2Input" type="file" accept=".csv" @change="onCSV2Change" style="display:none" />
                    <!-- <button v-if="csv2" class="btn-ghost" @click="clearCSV">Effacer</button> -->
                </div>

                <div class="file-group">
                    <div class="section-header">
                        <span class="section-icon">🗜</span>
                        <div>
                            <h2>Fichier ZIP (images)</h2>
                            <p class="section-desc">Importez le fichier ZIP contenant les images associées</p>
                        </div>
                    </div>

                    <div class="file-group">
                        <div class="file-drop file-drop-large" :class="{ 'has-file': zipFile }"
                            @click="$refs.zipInput.click()">
                            <span v-if="!zipFile">🗜 Cliquer pour sélectionner un fichier .zip</span>
                            <span v-else class="file-name">✓ {{ zipFile.name }} ({{ formatSize(zipFile.size) }})</span>
                        </div>
                        <input ref="zipInput" type="file" accept=".zip" @change="onZIPChange" style="display:none" />
                        <button v-if="zipFile" class="btn-ghost" @click="clearZIP">Effacer</button>
                    </div>
                </div>
            </div>

            <div class="actions">
                <!-- <button class="btn-primary" @click="doImportCSV" :disabled="!csv1 || !csv2 || csvStatus === 'loading'">
                    {{ csvStatus === 'loading' ? 'Import en cours...' : '📥 Importer les CSV' }}
                </button>
                <button v-if="csv1 || csv2" class="btn-ghost" @click="clearCSV">Effacer</button> -->
                <button class="btn-primary" @click="doImport" :disabled="!csv1 || !csv2 || status === 'loading'">
                    {{ status === 'loading' ? 'Import en cours...' : '📥 Importer les fichiers' }}
                </button>
                <button v-if="csv1 || csv2 || zipFile" class="btn-ghost" @click="clearFiles">Effacer</button>
            </div>

            <div v-if="status !== 'idle'" :class="['alert', `alert-${status}`]">
                {{ message }}
            </div>
        </div>

        <!-- Section ZIP -->
        <!-- <div class="card section-card">


            <div class="actions">
                <button class="btn-primary" @click="doImportZIP" :disabled="!zipFile || zipStatus === 'loading'">
                    {{ zipStatus === 'loading' ? 'Import en cours...' : '📥 Importer le ZIP' }}
                </button>
                <button v-if="zipFile" class="btn-ghost" @click="clearZIP">Effacer</button>
            </div>

            <div v-if="zipStatus !== 'idle'" :class="['alert', `alert-${zipStatus}`]">
                {{ zipMessage }}
            </div>
        </div> -->
    </div>
</template>

<script setup>
import { ref } from 'vue'
import { useImport } from '../../composables/useImport.js'

const { status, message, details, importCSVFiles } = useImport()

const csv1 = ref(null)
const csv2 = ref(null)
const zipFile = ref(null)

function onCSV1Change(e) { csv1.value = e.target.files[0] || null }
function onCSV2Change(e) { csv2.value = e.target.files[0] || null }
function onZIPChange(e) { zipFile.value = e.target.files[0] || null }

function clearFiles() { csv1.value = null; csv2.value = null; zipFile.value = null }
function clearCSV() { csv1.value = null; csv2.value = null }
function clearZIP() { zipFile.value = null }

async function doImport() {
    // On passe le ZIP directement à importCSVFiles — tout est géré dans le composable
    await importCSVFiles(csv1.value, csv2.value, zipFile.value)
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B'
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
</script>

<style scoped>
.import-page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}

.page-header h1 {
    font-size: 22px;
    font-weight: 700;
}

.page-subtitle {
    color: var(--color-text-muted);
    font-size: 14px;
    margin-top: 0.2rem;
}

.section-card {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

.section-header {
    display: flex;
    align-items: flex-start;
    gap: 1rem;
}

.section-icon {
    font-size: 24px;
    margin-top: 2px;
}

.section-header h2 {
    font-size: 16px;
    font-weight: 600;
}

.section-desc {
    color: var(--color-text-muted);
    font-size: 13px;
    margin-top: 0.2rem;
}

.file-inputs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
}

.file-group {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.file-group label {
    font-size: 12px;
    font-weight: 600;
    color: var(--color-text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.file-drop {
    border: 2px dashed var(--color-border);
    border-radius: var(--radius);
    padding: 1rem;
    text-align: center;
    cursor: pointer;
    color: var(--color-text-muted);
    font-size: 13px;
    transition: border-color 0.2s, background 0.2s;
    min-height: 64px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.file-drop:hover {
    border-color: var(--color-primary);
    background: rgba(108, 99, 255, 0.05);
}

.file-drop.has-file {
    border-color: var(--color-success);
    background: rgba(46, 204, 113, 0.05);
}

.file-drop-large {
    min-height: 80px;
}

.file-name {
    color: var(--color-success);
    font-weight: 500;
}

.actions {
    display: flex;
    gap: 0.75rem;
    align-items: center;
}

button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

.alert {
    padding: 0.75rem 1rem;
    border-radius: var(--radius);
    font-size: 14px;
}

.alert-loading {
    background: rgba(108, 99, 255, 0.1);
    color: var(--color-primary);
}

.alert-success {
    background: rgba(46, 204, 113, 0.12);
    color: var(--color-success);
    border: 1px solid rgba(46, 204, 113, 0.3);
}

.alert-error {
    background: rgba(231, 76, 60, 0.12);
    color: var(--color-danger);
    border: 1px solid rgba(231, 76, 60, 0.3);
}

@media (max-width: 600px) {
    .file-inputs {
        grid-template-columns: 1fr;
    }
}
</style>
