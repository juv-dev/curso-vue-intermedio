import * as quasar from 'quasar';

const quasarComponents = Object.fromEntries(
  Object.entries(quasar).filter(([name]) => /^Q[A-Z]/.test(name)),
);

export const quasarGlobal = {
  plugins: [[quasar.Quasar, {}]] as [[typeof quasar.Quasar, object]],
  components: quasarComponents,
  directives: { ClosePopup: quasar.ClosePopup },
};
