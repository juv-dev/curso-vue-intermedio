import { defineBoot } from '#q-app';
import { VueQueryPlugin } from '@tanstack/vue-query'

// "async" is optional;
// more info on params: https://v2.quasar.dev/quasar-cli/boot-files
export default defineBoot(async ({ app }) => {

  VueQueryPlugin.install(app, {
    // Configuraciones
  });

})
