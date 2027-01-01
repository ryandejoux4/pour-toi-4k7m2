const $ = (id) => document.getElementById(id);

const accueil = $("accueil");
const ouvrir = $("ouvrir");
const lecteur = $("lecteur");
const son = $("son");
const fin = $("fin");

/* --- Ouverture : elle allume la bougie, ton mot apparaît ligne par ligne --- */
const ouverture = $("ouverture");
const message = $("message");
const suite = $("suite");
const RYTHME = 1300; // temps entre deux lignes, en millisecondes

ouverture.addEventListener("click", () => {
  if (ouverture.classList.contains("allumee")) return;
  ouverture.classList.add("allumee");
  $("invite").hidden = true;
  $("bougie").disabled = true;

  const lignes = [...message.children];
  lignes.forEach((ligne, n) => { ligne.style.animationDelay = n * RYTHME + "ms"; });
  setTimeout(() => { message.hidden = false; }, 1400);
  setTimeout(() => { suite.hidden = false; suite.focus({ preventScroll: true }); }, 1400 + lignes.length * RYTHME);
});

suite.addEventListener("click", () => {
  accueil.hidden = false;
  if (nous.complete && nous.naturalWidth) planterLesRoses();
  ouverture.classList.add("partie");
  setTimeout(() => { ouverture.hidden = true; }, 900);
  allumerLumieres();
});

/* --- Les 42 lumières s'allument une par une --- */
function allumerLumieres() {
  for (let n = 0; n < 42; n++) {
    const lumiere = document.createElement("i");
    $("lumieres").append(lumiere);
    setTimeout(() => lumiere.classList.add("allumee"), 700 + n * 90);
  }
}

/* --- La photo, entourée de roses --- */
const photo = $("photo");
const nous = $("nous");

function ajouter(forme, x, y, taille, tour, attente, teinte = "") {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#" + forme);
  svg.append(use);
  svg.setAttribute("class", forme + " " + teinte);
  svg.setAttribute("width", taille);
  svg.setAttribute("height", forme === "feuille" ? taille / 2 : taille);
  svg.setAttribute("aria-hidden", "true");
  // 12 pixels vers l'extérieur, pour ne pas cacher les visages
  svg.style.left = `calc(${x}% + ${((x - 50) / 50) * 12}px)`;
  svg.style.top = `calc(${y}% + ${((y - 50) / 50) * 12}px)`;
  svg.style.setProperty("--tour", tour + "deg");
  svg.style.setProperty("--attente", attente + "ms");
  photo.append(svg);
}

function planterLesRoses() {
  if (photo.querySelector(".rose") || !nous.offsetWidth) return;
  const l = nous.offsetWidth;
  const h = nous.offsetHeight;
  const tour = 2 * (l + h);
  const nombre = Math.round(tour / 46); // une rose tous les 46 pixels environ

  // Donne la position (en %) à une distance d le long du cadre
  const position = (d) => {
    d = (d + tour) % tour;
    if (d < l) return [(d / l) * 100, 0, 0];
    if (d < l + h) return [100, ((d - l) / h) * 100, 90];
    if (d < 2 * l + h) return [100 - ((d - l - h) / l) * 100, 100, 180];
    return [0, 100 - ((d - 2 * l - h) / h) * 100, 270];
  };

  for (let n = 0; n < nombre; n++) {
    const [x, y, sens] = position(((n + 0.5) * tour) / nombre);
    ajouter("feuille", x, y, 50, sens + (n % 2 ? -52 : -128), n * 45);
  }
  const tailles = [66, 48, 58, 44, 62, 50];
  for (let n = 0; n < nombre; n++) {
    const [x, y] = position((n * tour) / nombre);
    ajouter("rose", x, y, tailles[n % 6], n * 47, n * 45 + 120, "t" + ((n * 2 + (n % 5 === 0 ? 1 : 0)) % 3));
  }
  // Les roses éclosent quand la photo arrive à l'écran
  new IntersectionObserver((vues, veille) => {
    if (vues.some((vue) => vue.isIntersecting)) { photo.classList.add("eclos"); veille.disconnect(); }
  }, { threshold: 0.25 }).observe(photo);
}

nous.addEventListener("load", planterLesRoses);
nous.addEventListener("error", () => { photo.hidden = true; });
if (nous.complete && !nous.naturalWidth) photo.hidden = true;

/* --- Les paroles --- */
const paroles = $("paroles");
const barre = $("barre");
let active = -1;
let mainLevee = 0; // moment où elle a fait défiler les paroles elle-même

const lignes = PAROLES.map(([moment, texte]) => {
  const ligne = document.createElement("button");
  ligne.type = "button";
  ligne.className = "ligne";
  ligne.textContent = texte;
  // Toucher une phrase emmène à ce moment de la chanson
  ligne.addEventListener("click", () => {
    son.currentTime = moment;
    mainLevee = 0;
    jouer();
    afficher(true);
  });
  paroles.append(ligne);
  return ligne;
});

const enTemps = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

/* Défilement maison : un seul mouvement à la fois, toujours fluide */
let defile = 0;
function centrer(duree) {
  cancelAnimationFrame(defile);
  const ligne = lignes[Math.max(0, active)];
  const place = lecteur.classList.contains("avec-photo") ? 0.7 : 0.42;
  const arrivee = Math.max(0, ligne.offsetTop - (paroles.clientHeight - ligne.offsetHeight) * place);
  const depart = paroles.scrollTop;
  if (!duree) { paroles.scrollTop = arrivee; return; }
  const debut = performance.now();
  const avancer = (maintenant) => {
    const x = Math.min(1, Math.max(0, (maintenant - debut) / duree));
    const doux = x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
    paroles.scrollTop = depart + (arrivee - depart) * doux;
    if (x < 1) defile = requestAnimationFrame(avancer);
  };
  defile = requestAnimationFrame(avancer);
}

function afficher(force = false) {
  const t = son.currentTime;
  let n = -1;
  while (n + 1 < PAROLES.length && PAROLES[n + 1][0] - 0.15 <= t) n++;

  // La photo arrive, ou repart : les paroles se décalent pour lui laisser la place
  const avecPhoto = t >= PHOTO[0] && t < PHOTO[1];
  let duree = 650;
  if (avecPhoto !== lecteur.classList.contains("avec-photo")) {
    lecteur.classList.toggle("avec-photo", avecPhoto);
    force = true;
    duree = 1600; // plus lent, en même temps que la photo
  }

  if (n !== active || force) {
    active = n;
    lignes.forEach((ligne, i) => {
      ligne.classList.toggle("active", i === n);
      ligne.classList.toggle("passee", i < n);
    });
    if (Date.now() - mainLevee > 3500) centrer(duree);
  }
  montrerFinal(t >= FINAL);
  barre.value = t;
  barre.style.setProperty("--p", (t / barre.max) * 100 + "%");
  $("ecoule").textContent = enTemps(t);
}

function boucle() {
  if (lecteur.hidden) return;
  if (!son.paused) afficher();
  requestAnimationFrame(boucle);
}

for (const geste of ["touchmove", "wheel"]) {
  paroles.addEventListener(geste, () => { mainLevee = Date.now(); cancelAnimationFrame(defile); }, { passive: true });
}

/* --- Le final : feux d'artifice --- */
const toile = $("feux");
const ctx = toile.getContext("2d");
const COULEURS = ["#ff8fab", "#ffd166", "#fff1cf", "#ff5d8f", "#ffb347", "#f7b2c8"];
const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
let etincelles = [];
let prochaine = 0;
let compte = 0;
let dernier = 0;

function exploser(x, y, enCoeur) {
  const couleur = COULEURS[compte % COULEURS.length];
  const taille = Math.min(toile.clientWidth, 560) * (enCoeur ? 0.021 : 0.85 + Math.random() * 0.5);
  const nombre = enCoeur ? 84 : 96;
  for (let n = 0; n < nombre; n++) {
    const a = (n / nombre) * Math.PI * 2;
    let vx, vy;
    if (enCoeur) { // la célèbre courbe en forme de cœur
      vx = 16 * Math.sin(a) ** 3 * taille;
      vy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * taille;
    } else {
      const force = taille * (0.3 + Math.random() * 0.7);
      vx = Math.cos(a) * force;
      vy = Math.sin(a) * force;
    }
    etincelles.push({ x, y, vx, vy, age: 0, vie: (enCoeur ? 2.1 : 1.6) + Math.random() * 0.7, couleur: enCoeur ? "#ff7a9c" : n % 4 ? couleur : "#fff1cf", coeur: enCoeur });
  }
}

function dessiner(maintenant) {
  if (fin.hidden) return;
  const dt = Math.min(0.04, (maintenant - dernier) / 1000);
  dernier = maintenant;
  const l = toile.clientWidth;
  const h = toile.clientHeight;
  ctx.clearRect(0, 0, l, h);

  if (maintenant > prochaine && compte < 42) { // 42 feux, un par année
    const enCoeur = compte % 4 === 0;
    exploser(l * (enCoeur ? 0.3 + Math.random() * 0.4 : 0.1 + Math.random() * 0.8), h * (0.12 + Math.random() * 0.26 + (compte % 3 === 2 ? 0.45 : 0)), enCoeur);
    compte++;
    prochaine = maintenant + (compte < 7 ? 90 : 240 + Math.random() * 170); // une grosse salve pour commencer
  }

  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  etincelles = etincelles.filter((e) => (e.age += dt) < e.vie);
  for (const e of etincelles) {
    const frein = Math.exp(-(e.coeur ? 1.9 : 1.6) * dt);
    e.vx *= frein;
    e.vy = e.vy * frein + (e.coeur ? 14 : 46) * dt;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    ctx.globalAlpha = (1 - e.age / e.vie) ** 0.55;
    ctx.strokeStyle = e.couleur;
    ctx.lineWidth = e.coeur ? 3.6 : 2.6;
    ctx.beginPath();
    ctx.moveTo(e.x - e.vx * 0.1, e.y - e.vy * 0.1);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (compte < 42 || etincelles.length) requestAnimationFrame(dessiner);
}

function montrerFinal(oui) {
  if (!oui) annulerNotif();
  if (oui !== fin.hidden) return; // déjà dans le bon état
  fin.hidden = !oui;
  $("boutons").classList.remove("visible");
  if (!oui || calme) return;
  const nettete = Math.min(2, devicePixelRatio || 1);
  toile.width = toile.clientWidth * nettete;
  toile.height = toile.clientHeight * nettete;
  ctx.setTransform(nettete, 0, 0, nettete, 0, 0);
  etincelles = [];
  compte = 0;
  prochaine = 0;
  dernier = performance.now();
  requestAnimationFrame(dessiner);
}

/* --- La notification : 3 secondes de calme après le dernier feu d'artifice --- */
const notif = $("notif");
const ding = $("ding");
const VIBRATION = [350, 130, 350, 130, 500]; // vibre, pause, vibre... en millisecondes
let veille = 0;

function attendreNotif() {
  annulerNotif();
  let calmeDepuis = Date.now();
  veille = setInterval(() => {
    const encoreDesFeux = !calme && (compte < 42 || etincelles.length);
    if (encoreDesFeux || document.hidden) calmeDepuis = Date.now();
    if (Date.now() - calmeDepuis < 3000) return;
    clearInterval(veille);
    notif.classList.remove("partie");
    notif.hidden = false;
    ding.muted = false;
    ding.currentTime = 0;
    ding.play().catch(() => {});
    if (navigator.vibrate) navigator.vibrate(VIBRATION); // Android seulement
  }, 200);
}
function annulerNotif() {
  clearInterval(veille);
  notif.hidden = true;
}
notif.addEventListener("click", () => {
  notif.classList.add("partie");
  setTimeout(() => { notif.hidden = true; }, 350);
  $("boutons").classList.add("visible");
});

/* --- L'écran reste allumé pendant la chanson --- */
let eveil = null;
async function garderAllume() {
  try { if (!eveil || eveil.released) eveil = await navigator.wakeLock.request("screen"); } catch { /* pas disponible */ }
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && !lecteur.hidden) garderAllume(); });

/* --- Lecture --- */
function jouer() { son.play().catch(() => lecteur.classList.add("en-pause")); }

son.addEventListener("loadedmetadata", () => { barre.max = son.duration; $("duree").textContent = enTemps(Math.round(son.duration)); });
son.addEventListener("play", () => { lecteur.classList.remove("en-pause"); $("jouer").setAttribute("aria-label", "Pause"); });
son.addEventListener("pause", () => { lecteur.classList.add("en-pause"); $("jouer").setAttribute("aria-label", "Lecture"); });
son.addEventListener("ended", () => { montrerFinal(true); attendreNotif(); });
$("jouer").addEventListener("click", () => (son.paused ? jouer() : son.pause()));
barre.addEventListener("input", () => { son.currentTime = barre.value; mainLevee = 0; afficher(true); });

function lancer() {
  montrerFinal(false);
  lecteur.hidden = false;
  accueil.inert = true; // on ne peut plus toucher l'accueil derrière
  document.documentElement.style.overflow = "hidden";
  garderAllume();
  // Prépare le son de la notification tant qu'elle touche l'écran (sinon l'iPhone le bloque)
  ding.muted = true;
  ding.play().then(() => ding.pause()).catch(() => {});
  son.currentTime = 0;
  active = -1;
  mainLevee = 0;
  jouer();
  afficher(true);
  centrer(0);
  requestAnimationFrame(boucle);
}

function fermer() {
  son.pause();
  montrerFinal(false);
  lecteur.hidden = true;
  if (eveil) eveil.release().catch(() => {});
  eveil = null;
  accueil.inert = false;
  document.documentElement.style.overflow = "";
  ouvrir.focus({ preventScroll: true });
}

ouvrir.addEventListener("click", () => {
  // Une étape dans l'historique : le bouton Retour du téléphone ferme le lecteur, pas le site
  history.pushState({ lecteur: true }, "");
  lancer();
});
$("fermer").addEventListener("click", () => history.back());
$("revoir").addEventListener("click", () => { son.currentTime = 0; mainLevee = 0; jouer(); afficher(true); });
$("retour").addEventListener("click", () => {
  history.back();
  setTimeout(() => photo.scrollIntoView({ behavior: "smooth", block: "center" }), 350);
});
window.addEventListener("popstate", () => { if (!lecteur.hidden) fermer(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lecteur.hidden) history.back(); });

/* --- Titre et pochette sur l'écran verrouillé --- */
if ("mediaSession" in navigator) {
  navigator.mediaSession.metadata = new MediaMetadata({
    title: "Maman, regarde",
    artist: "Ryan, ton Chou",
    artwork: [{ src: "pochette.jpg", sizes: "1080x1080", type: "image/jpeg" }],
  });
}
