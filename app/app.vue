<template>
  <main>
    <NuxtPage />
  </main>
</template>

<style>
body { margin: 0; background: #f6f4f0; color: #222; font: 16px/1.5 system-ui, sans-serif; }
main { max-width: 440px; margin: 8vh auto; padding: 32px; background: #fff; border: 1px solid #ddd6cb; border-radius: 12px; }
h1 { margin: 0 0 16px; font-size: 24px; line-height: 1.3; }
label { display: block; margin: 12px 0; }
input { display: block; box-sizing: border-box; width: 100%; margin-top: 4px; padding: 10px; border: 1px solid #999; border-radius: 6px; font: inherit; }
button { padding: 10px 18px; border: 1px solid #b23a16; border-radius: 6px; background: #b23a16; color: #fff; font: inherit; cursor: pointer; }
button.secondary { background: #fff; color: #b23a16; }
button:disabled { opacity: .6; cursor: default; }
.actions { display: flex; gap: 12px; margin-top: 24px; }
.error { padding: 10px 12px; border-radius: 6px; background: #fdeceb; color: #8f1d14; }
</style>
