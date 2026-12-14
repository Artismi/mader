/**
 * Il formato delle tavole di una giornata. Di solito il foglio del carosello (4:5); quando la giornata nasce per un reel,
 * le tavole nascono verticali (9:16) con le stesse regole: stessa grammatica, stessi modelli d'impaginazione, stesso
 * redattore. Il reel non riadatta tavole fatte per un'altra pagina: le sue tavole sono fatte per lui.
 */
export const formato = { W: 800, H: 1000, verticale: false }
export function impostaFormato(verticale: boolean) { formato.verticale = verticale; formato.W = 800; formato.H = verticale ? 1422 : 1000 }
