<template>
  <div class="layout-public">
    <header class="layout-public__header">
      <nav class="layout-public__nav">
        <RouterLink to="/employees" class="nav-link">Salariés</RouterLink>
      </nav>
      <RouterLink to="/backoffice" class="btn btn--ghost btn--sm">Back-office</RouterLink>
    </header>

    <main class="layout-public__main">
      <RouterView />
    </main>
  </div>
</template>

<script setup>
// Layout FrontOffice — accessible sans authentification
</script>
