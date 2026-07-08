import React, { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList, AlertTriangle,
  Calendar, Settings, LogOut, Plus, Pencil, Trash2, X, Check, Search,
  ChevronRight, BookOpen, Building2, KeyRound, Bell, Upload, FileSpreadsheet, ArrowRight,
  Wallet, Receipt, TrendingUp, Star, Lightbulb, Image as ImageIcon, Clock, FileText, Award, Printer, FileUp,
  User, MapPin, CheckSquare, CalendarClock, BarChart3, Briefcase, History, HelpCircle, Download, Eye, EyeOff, RotateCcw,
  MessageCircle, FileWarning
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid, Legend, LineChart, Line } from "recharts";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { supabase } from "./supabaseClient";

/* ============================================================
   CENTRE DE FORMATION PROFESSIONNELLE — OUTIL DE GESTION
   Rôles : formateur / scolarite / chef / promoteur
   Stockage : Supabase (table kv_store, partagée entre tous les utilisateurs)
   ============================================================ */

const ROLES = {
  formateur: { label: "Formateur", code: "1234" },
  scolarite: { label: "Scolarité", code: "2345" },
  chef: { label: "Chef d'établissement", code: "3456" },
  promoteur: { label: "Promoteur", code: "4567" },
};

const LOGO_CESAME = "data:image/jpeg;base64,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";

const DEFAULT_CONFIG = {
  etablissementNom: "Centre de Formation Professionnelle",
  anneeAcademique: "2026-2027",
  villeCode: "B",
  sectionCode: "SF",
  agrementMinefop: "262/MINEFOP/SG/DFOP/SDGSF/SACD",
  directeurNom: "Patrick WABO",
  siegeAdresse: "Bertoua – Cameroun",
  telephonesEtablissement: "675-18-96-91",
  emailEtablissement: "cesameformationbta@gmail.com",
  localisationDetail: "sis Quartier Enia, Bertoua",
  filieres: [
    { id: "f1", nom: "Informatique", abreviation: "INFO", type: "longue", dureeMois: 12 },
    { id: "f2", nom: "Couture / Mode", abreviation: "COUT", type: "longue", dureeMois: 12 },
    { id: "f3", nom: "Électricité Bâtiment", abreviation: "ELEC", type: "longue", dureeMois: 12 },
  ],
  classes: [],
  matieres: [],
  fraisParFiliere: {},
  seuilReussite: 10,
  seuilInsolvabiliteMensuel: 50000,
  prochainNumeroAttestation: 1,
  accessCodes: {
    formateur: "1627dbf308f962",
    scolarite: "14023b274d4292",
    chef: "5fecf5f76741",
    promoteur: "ade2918cba30d",
  },
};

const STATUT_COLORS = {
  actif: "#2F6F4E", suspendu: "#C89B3C", exclu: "#B3402E", diplome: "#1B4332",
  permanent: "#2F6F4E", vacataire: "#4A5859",
};

function uid() { return Math.random().toString(36).slice(2, 10); }
function todayISO() { return new Date().toISOString().slice(0, 10); }

function anneeCourte(anneeAcademique) {
  const m = String(anneeAcademique || "").match(/(\d{4})/);
  return m ? m[1].slice(2) : "00";
}

function sansAccents(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

function hacherCode(valeur) {
  const str = String(valeur);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function suggererAbreviation(nom) {
  const motsVides = ["de", "du", "des", "en", "et", "la", "le", "les", "à", "a", "pour", "d'", "l'"];
  const mots = sansAccents(nom).replace(/[\/\-']/g, " ").split(/\s+/).filter(Boolean);
  const significatifs = mots.filter(m => !motsVides.includes(m.toLowerCase()));
  const base = (significatifs[0] || mots[0] || nom).toUpperCase().replace(/[^A-Z]/g, "");
  return base.slice(0, 4) || "FIL";
}

function distanceLevenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function similariteNoms(a, b) {
  const na = sansAccents(a).toLowerCase().replace(/[^a-z0-9]/g, "");
  const nb = sansAccents(b).toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const dist = distanceLevenshtein(na, nb);
  return 1 - dist / Math.max(na.length, nb.length);
}

function detecterDoublonsFilieres(filieres) {
  const paires = [];
  for (let i = 0; i < filieres.length; i++) {
    for (let j = i + 1; j < filieres.length; j++) {
      const score = similariteNoms(filieres[i].nom, filieres[j].nom);
      if (score >= 0.78) paires.push({ a: filieres[i], b: filieres[j], score });
    }
  }
  return paires.sort((x, y) => y.score - x.score);
}

function fusionnerFilieres(store, garderId, supprimerId) {
  const { config, setConfig, apprenants, setApprenants, seances, setSeances } = store;
  const nouveauxFrais = { ...config.fraisParFiliere };
  if (nouveauxFrais[supprimerId] !== undefined && nouveauxFrais[garderId] === undefined) nouveauxFrais[garderId] = nouveauxFrais[supprimerId];
  delete nouveauxFrais[supprimerId];
  setConfig({
    ...config,
    filieres: config.filieres.filter(f => f.id !== supprimerId),
    classes: config.classes.map(c => c.filiereId === supprimerId ? { ...c, filiereId: garderId } : c),
    matieres: config.matieres.map(m => m.filiereId === supprimerId ? { ...m, filiereId: garderId } : m),
    fraisParFiliere: nouveauxFrais,
  });
  setApprenants(apprenants.map(a => a.filiereId === supprimerId ? { ...a, filiereId: garderId } : a));
  setSeances(seances.map(s => s.filiereId === supprimerId ? { ...s, filiereId: garderId } : s));
}

function detecterDoublonsApprenants(apprenants) {
  const paires = [];
  for (let i = 0; i < apprenants.length; i++) {
    for (let j = i + 1; j < apprenants.length; j++) {
      const nomA = `${apprenants[i].nom} ${apprenants[i].prenom}`;
      const nomB = `${apprenants[j].nom} ${apprenants[j].prenom}`;
      const score = similariteNoms(nomA, nomB);
      if (score >= 0.82) paires.push({ a: apprenants[i], b: apprenants[j], score });
    }
  }
  return paires.sort((x, y) => y.score - x.score);
}

function fusionnerApprenants(store, garderId, supprimerId) {
  const { notes, setNotes, paiements, setPaiements, incidents, setIncidents, appels, setAppels, mentions, setMentions, stages, setStages, apprenants, setApprenants } = store;
  const remap = (id) => id === supprimerId ? garderId : id;
  setNotes(notes.map(n => n.apprenantId === supprimerId ? { ...n, apprenantId: garderId } : n));
  setPaiements(paiements.map(p => p.apprenantId === supprimerId ? { ...p, apprenantId: garderId } : p));
  setIncidents(incidents.map(i => i.apprenantId === supprimerId ? { ...i, apprenantId: garderId } : i));
  setAppels(appels.map(a => a.apprenantId === supprimerId ? { ...a, apprenantId: garderId } : a));
  setMentions(mentions.map(m => m.apprenantId === supprimerId ? { ...m, apprenantId: garderId } : m));
  setStages(stages.map(s => s.apprenantId === supprimerId ? { ...s, apprenantId: garderId } : s));
  setApprenants(apprenants.filter(a => a.id !== supprimerId));
}

function genererMatricule(config, filiere, apprenantsExistants) {
  if (!filiere) return "";
  const prefixe = `${config.villeCode || "B"}${config.sectionCode || "SF"}${anneeCourte(config.anneeAcademique)}${filiere.abreviation || filiere.nom.slice(0, 4).toUpperCase()}`;
  const dejaUtilises = apprenantsExistants.filter(a => a.matricule && a.matricule.startsWith(prefixe)).length;
  const numero = String(dejaUtilises + 1).padStart(3, "0");
  return `${prefixe}${numero}`;
}

function genererMatriculeFormateur(config, formateursExistants) {
  const prefixe = `${config.villeCode || "B"}${config.sectionCode || "SF"}${anneeCourte(config.anneeAcademique)}FOR`;
  const dejaUtilises = formateursExistants.filter(f => f.matricule && f.matricule.startsWith(prefixe)).length;
  const numero = String(dejaUtilises + 1).padStart(3, "0");
  return `${prefixe}${numero}`;
}

function genererNumeroRecu(config, paiementsExistants) {
  const prefixe = `REC${anneeCourte(config.anneeAcademique)}`;
  const numero = String(paiementsExistants.length + 1).padStart(4, "0");
  return `${prefixe}-${numero}`;
}

function matieresPourFiliere(config, filiereId) {
  const tronc = config.matieres.filter(m => m.troncCommun);
  const specifiques = config.matieres.filter(m => !m.troncCommun && m.filiereId === filiereId);
  return { tronc, specifiques, toutes: [...tronc, ...specifiques] };
}

function moyennePonderee(notesFiltrees, matieres) {
  let sumPond = 0, sumCoef = 0;
  notesFiltrees.forEach(n => {
    const mat = matieres.find(m => m.id === n.matiereId);
    const coef = mat?.coefficient || 1;
    sumPond += n.valeur * coef; sumCoef += coef;
  });
  return sumCoef ? sumPond / sumCoef : null;
}

function mention(moyenne) {
  if (moyenne === null) return "—";
  if (moyenne >= 16) return "Très Bien";
  if (moyenne >= 14) return "Bien";
  if (moyenne >= 12) return "Assez Bien";
  if (moyenne >= 10) return "Passable";
  return "Insuffisant";
}

function plagesMoisPrecedent() {
  const now = new Date();
  const premier = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const dernier = new Date(now.getFullYear(), now.getMonth(), 0);
  const toISO = (d) => d.toISOString().slice(0, 10);
  return { debut: toISO(premier), fin: toISO(dernier), label: premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }) };
}

function derniers6Mois() {
  const now = new Date();
  const mois = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    mois.push({ cle: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("fr-FR", { month: "short" }), present: 0, absent: 0 });
  }
  return mois;
}

function enregistrerActivite(store, role, action, details) {
  const entree = { id: uid(), date: todayISO(), heure: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), role, action, details };
  store.setJournal([entree, ...(store.journal || [])].slice(0, 500));
}

function exporterTout(store) {
  const wb = XLSX.utils.book_new();
  const addSheet = (data, nom) => {
    const contenu = (data && data.length) ? data : [{}];
    const ws = XLSX.utils.json_to_sheet(contenu);
    XLSX.utils.book_append_sheet(wb, ws, nom.slice(0, 31));
  };
  addSheet(store.apprenants, "Apprenants");
  addSheet(store.formateurs, "Formateurs");
  addSheet(store.notes, "Notes");
  addSheet(store.paiements, "Paiements");
  addSheet(store.incidents, "Comportement");
  addSheet(store.evenements, "Agenda");
  addSheet(store.config.filieres, "Filieres");
  addSheet(store.config.matieres, "Matieres");
  addSheet(store.config.classes, "Classes_Sessions");
  addSheet(store.seances, "Suivi_cours");
  addSheet(store.mentions, "Talents");
  addSheet(store.suggestions, "Suggestions");
  addSheet(store.appels, "Appel_journalier");
  addSheet(store.creneaux, "Emploi_du_temps");
  addSheet(store.stages, "Stages_Insertion");
  addSheet(store.journal, "Journal_activite");
  XLSX.writeFile(wb, `export_${(store.config.etablissementNom || "centre").replace(/\s+/g, "_")}_${todayISO()}.xlsx`);
}

/* Analyse un texte extrait d'un fichier Word pour repérer, par section,
   la filière concernée (ou "tronc commun") et la liste de ses modules. */
function parseModulesWord(texte, filieres) {
  const lignes = texte.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const sections = [];
  let courant = null;

  function detecterEnTete(ligne) {
    const nettoye = ligne.toLowerCase().replace(/^(filière|spécialité|section)\s*:?\s*/i, "").replace(/[:.]+$/, "").trim();
    if (!nettoye) return null;
    if (nettoye.includes("tronc commun")) return { type: "tronc" };
    const matched = filieres.find(f => nettoye === f.nom.toLowerCase() || nettoye.startsWith(f.nom.toLowerCase()));
    if (matched) return { type: "filiere", filiere: matched };
    if (/^(filière|spécialité|section)\s*:/i.test(ligne)) return { type: "inconnue", texte: ligne };
    return null;
  }

  lignes.forEach((ligne) => {
    const entete = detecterEnTete(ligne);
    if (entete) {
      if (entete.type === "tronc") courant = { assignment: "tronc", nomSection: "Tronc commun", modules: [] };
      else if (entete.type === "filiere") courant = { assignment: entete.filiere.id, nomSection: entete.filiere.nom, modules: [] };
      else courant = { assignment: "", nomSection: entete.texte, modules: [] };
      sections.push(courant);
      return;
    }
    if (!courant) return;
    let contenu = ligne.replace(/^[-•*\u2022]+\s*/, "").replace(/^\d+[.)]\s*/, "").trim();
    if (!contenu) return;
    let coefficient = 1;
    const coefMatch = contenu.match(/\(?\s*coef(?:ficient)?\s*[:.]?\s*(\d+)\s*\)?/i);
    if (coefMatch) { coefficient = parseInt(coefMatch[1], 10); contenu = contenu.replace(coefMatch[0], "").trim(); }
    contenu = contenu.replace(/[-–:]+$/, "").trim();
    if (contenu) courant.modules.push({ nom: contenu, coefficient, selected: true });
  });

  return sections.filter(s => s.modules.length > 0);
}

/* Filet de sécurité : certains environnements d'aperçu n'exécutent pas le compilateur
   Tailwind JIT, donc les classes en notation arbitraire (ex: bg-[#1B4332]) peuvent être
   ignorées silencieusement. On redéfinit ces mêmes classes en CSS classique ici pour
   garantir qu'elles s'appliquent toujours, quel que soit l'environnement de rendu. */
function BrandStyles() {
  return (
    <style>{`
      .bg-\\[\\#1B4332\\] { background-color: #1B4332 !important; }
      .bg-\\[\\#B3402E\\] { background-color: #B3402E !important; }
      .bg-\\[\\#2F6F4E\\] { background-color: #2F6F4E !important; }
      .bg-\\[\\#F7F5F0\\] { background-color: #F7F5F0 !important; }
      .bg-\\[\\#C89B3C\\]\\/10 { background-color: rgba(200,155,60,0.1) !important; }
      .bg-\\[\\#C89B3C\\]\\/20 { background-color: rgba(200,155,60,0.2) !important; }
      .border-\\[\\#1B4332\\] { border-color: #1B4332 !important; }
      .border-\\[\\#C89B3C\\] { border-color: #C89B3C !important; }
      .border-\\[\\#B3402E\\] { border-color: #B3402E !important; }
      .text-\\[\\#1B4332\\] { color: #1B4332 !important; }
      .text-\\[\\#2F6F4E\\] { color: #2F6F4E !important; }
      .text-\\[\\#B3402E\\] { color: #B3402E !important; }
      .text-\\[\\#C89B3C\\] { color: #C89B3C !important; }
      .hover\\:bg-\\[\\#153728\\]:hover { background-color: #153728 !important; }
      .hover\\:bg-\\[\\#B3402E\\]\\/10:hover { background-color: rgba(179,64,46,0.1) !important; }
      .hover\\:text-\\[\\#B3402E\\]:hover { color: #B3402E !important; }
      .hover\\:text-\\[\\#1B4332\\]:hover { color: #1B4332 !important; }
      .hover\\:text-\\[\\#2F6F4E\\]:hover { color: #2F6F4E !important; }
      .focus\\:border-\\[\\#1B4332\\]:focus { border-color: #1B4332 !important; }
      .focus\\:ring-\\[\\#1B4332\\]\\/30:focus { box-shadow: 0 0 0 3px rgba(27,67,50,0.3) !important; }
      @media print {
        .no-print { display: none !important; }
        .print-page { page-break-after: always; }
        .print-page:last-child { page-break-after: auto; }
        body, .printable-root { background: white !important; }
      }
      .form-grid-2 { display: grid; grid-template-columns: 1fr; gap: 0.75rem; }
      .form-grid-3 { display: grid; grid-template-columns: 1fr; gap: 0.75rem; }
      .form-section { background: #FAFAF8; border: 1px solid #EEEBE4; border-radius: 0.75rem; padding: 1rem; }
      .form-section-title { display: flex; align-items: center; gap: 0.5rem; font-size: 0.8rem; font-weight: 600; color: #1B4332; text-transform: uppercase; letter-spacing: 0.03em; margin-bottom: 0.75rem; }
      @media (min-width: 560px) {
        .form-grid-2 { grid-template-columns: 1fr 1fr; }
        .form-grid-3 { grid-template-columns: 1fr 1fr 1fr; }
      }
      .app-shell { display: flex; flex-direction: column; }
      .app-sidebar { width: 100%; }
      .app-nav { display: flex; flex-direction: row; overflow-x: auto; }
      .app-nav-item { display: flex; align-items: center; gap: 0.5rem; padding: 0.625rem 1rem; font-size: 0.8rem; white-space: nowrap; }
      .app-footer { display: flex; align-items: center; justify-content: space-between; }
      .app-footer-label { display: none; }
      .app-logout-btn { margin-left: 0.75rem; }
      .app-main-content { padding: 1.5rem 1rem; }
      .stats-grid-4, .stats-grid-5 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
      @media (min-width: 768px) {
        .app-shell { flex-direction: row; }
        .app-sidebar { width: 15rem; flex-shrink: 0; }
        .app-nav { flex-direction: column; overflow-x: visible; }
        .app-nav-item { gap: 0.75rem; padding: 0.625rem 1.25rem; font-size: 0.875rem; }
        .app-footer { display: block; }
        .app-footer-label { display: block; }
        .app-logout-btn { margin-left: 0; margin-top: 0.5rem; }
        .app-main-content { padding: 2rem; }
        .stats-grid-4 { grid-template-columns: repeat(4, 1fr); }
        .stats-grid-5 { grid-template-columns: repeat(5, 1fr); }
      }
    `}</style>
  );
}

async function loadKey(key, fallback) {
  try {
    const { data, error } = await supabase.from("kv_store").select("value").eq("key", key).maybeSingle();
    if (error || !data) return fallback;
    return data.value ?? fallback;
  } catch { return fallback; }
}
async function saveKey(key, value) {
  try {
    const { error } = await supabase.from("kv_store").upsert({ key, value, updated_at: new Date().toISOString() });
    if (error) console.error("save error", key, error);
  } catch (e) { console.error("save error", key, e); }
}

/* ---------- UI atoms ---------- */
function Card({ children, className = "" }) {
  return <div className={`bg-white rounded-xl border border-stone-200 shadow-sm ${className}`}>{children}</div>;
}
function Badge({ children, color }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
      style={{ backgroundColor: `${color}1a`, color }}>
      {children}
    </span>
  );
}
function Btn({ children, onClick, variant = "primary", type = "button", small }) {
  const base = `inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors ${small ? "px-2.5 py-1.5 text-xs" : "px-4 py-2 text-sm"}`;
  const styles = {
    primary: "bg-[#1B4332] text-white hover:bg-[#153728]",
    ghost: "bg-transparent text-stone-600 hover:bg-stone-100",
    danger: "bg-transparent text-[#B3402E] hover:bg-[#B3402E]/10",
    outline: "border border-stone-300 text-stone-700 hover:bg-stone-50",
  };
  return <button type={type} onClick={onClick} className={`${base} ${styles[variant]}`}>{children}</button>;
}
function Field({ label, help, children }) {
  return (
    <label className="block">
      <span className="flex items-center gap-1 text-xs font-medium text-stone-500 mb-1">
        {label}
        {help && <HelpCircle size={12} className="text-stone-400 cursor-help" title={help} />}
      </span>
      {children}
    </label>
  );
}
const inputCls = "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1B4332]/30 focus:border-[#1B4332]";

function Modal({ title, onClose, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, overflowY: "auto", WebkitOverflowScrolling: "touch", backgroundColor: "rgba(0,0,0,0.4)", zIndex: 50 }} onClick={onClose}>
      <div style={{ minHeight: "100%" }} className="flex items-start justify-center p-4 py-8">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
            <h3 className="font-serif text-lg text-stone-800">{title}</h3>
            <button onClick={onClose} className="text-stone-400 hover:text-stone-700"><X size={18} /></button>
          </div>
          <div className="p-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
function Empty({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-stone-400 gap-2">
      <Icon size={28} strokeWidth={1.5} />
      <p className="text-sm">{text}</p>
    </div>
  );
}

/* ============================================================
   LOGIN
   ============================================================ */
function Login({ config, onLogin, onResetCodes }) {
  const [role, setRole] = useState("scolarite");
  const [code, setCode] = useState("");
  const [voir, setVoir] = useState(false);
  const [error, setError] = useState("");
  const [tentatives, setTentatives] = useState(0);
  const [bloqueJusqua, setBloqueJusqua] = useState(0);
  const [verification, setVerification] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const codes = config?.accessCodes || DEFAULT_CONFIG.accessCodes;
  const bloque = bloqueJusqua > Date.now();

  function attemptLogin() {
    if (bloque || verification) return;
    const empreinte = hacherCode(code.trim());
    if (empreinte === codes[role]) {
      setError(""); setTentatives(0); onLogin(role);
    } else {
      const n = tentatives + 1;
      setTentatives(n);
      if (n >= 5) {
        setBloqueJusqua(Date.now() + 30000);
        setError("Trop de tentatives incorrectes. Réessaie dans 30 secondes.");
      } else {
        setError("Code d'accès incorrect pour le profil « " + ROLES[role].label + " ». Vérifie le profil sélectionné et réessaie.");
      }
    }
  }
  function submit(e) {
    e.preventDefault();
    attemptLogin();
  }
  function reinitialiserCodes() {
    onResetCodes();
    setConfirmReset(true);
    setError("");
    setCode("");
    setTentatives(0);
    setBloqueJusqua(0);
  }

  return (
    <div style={{ position: "fixed", inset: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }} className="bg-[#F7F5F0]">
    <BrandStyles />
    <div className="px-4 py-8">
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-5">
          <img src={LOGO_CESAME} alt="Logo" className="h-16 mx-auto mb-3 rounded" />
          <h1 className="font-serif text-lg text-stone-800">{config?.etablissementNom || DEFAULT_CONFIG.etablissementNom}</h1>
          <p className="text-stone-500 text-xs mt-1">Année académique {config?.anneeAcademique || DEFAULT_CONFIG.anneeAcademique}</p>
        </div>
        <Card className="p-5">
          <form onSubmit={submit} className="space-y-3">
            <Field label="Profil d'accès">
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(ROLES).map(([key, r]) => (
                  <button type="button" key={key} onClick={() => setRole(key)}
                    className={`px-2 py-2 rounded-lg text-xs font-medium border transition-colors leading-tight ${role === key ? "bg-[#1B4332] text-white border-[#1B4332]" : "border-stone-300 text-stone-600 hover:bg-stone-50"}`}>
                    {r.label}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Code d'accès">
              <div className="relative">
                <input type={voir ? "text" : "password"} inputMode="text" className={`${inputCls} pr-9`} value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); attemptLogin(); } }}
                  placeholder="••••" autoFocus disabled={bloque} />
                <button type="button" onClick={() => setVoir(!voir)} className="absolute right-2.5 top-2.5 text-stone-400 hover:text-stone-700">
                  {voir ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>
            {error && <p className="text-sm text-white bg-[#B3402E] rounded-lg px-3 py-2">{error}</p>}
            <button type="button" onClick={attemptLogin} disabled={bloque || verification} className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg font-medium bg-[#1B4332] text-white hover:bg-[#153728] px-4 py-2.5 text-sm disabled:opacity-50">
              <Check size={15} /> {verification ? "Vérification…" : "Se connecter"}
            </button>
          </form>
        </Card>
        <p className="text-center text-xs text-stone-400 mt-3">Demande ton code d'accès au chef d'établissement ou au promoteur.</p>

        <div className="text-center mt-4">
          {confirmReset ? (
            <p className="text-xs text-[#2F6F4E]">Codes réinitialisés aux valeurs par défaut — réessaie avec 1234 / 2345 / 3456 / 4567 selon le profil.</p>
          ) : (
            <button type="button" onClick={reinitialiserCodes} className="text-xs text-stone-400 hover:text-stone-600 inline-flex items-center gap-1 underline">
              <RotateCcw size={12} /> Ça ne marche pas ? Réinitialiser les codes d'accès par défaut
            </button>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}

/* ============================================================
   APP SHELL
   ============================================================ */
const NAV = [
  { key: "dashboard", label: "Tableau de bord", icon: LayoutDashboard, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "apprenants", label: "Scolarité", icon: Users, roles: ["scolarite", "chef", "promoteur", "formateur"] },
  { key: "appel", label: "Appel journalier", icon: CheckSquare, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "formateurs", label: "Formateurs", icon: BookOpen, roles: ["chef", "promoteur", "scolarite"] },
  { key: "contrats", label: "Contrats formateurs", icon: FileText, roles: ["chef", "promoteur"] },
  { key: "conformite", label: "Conformité formateurs", icon: CheckSquare, roles: ["chef", "promoteur"] },
  { key: "emploi_temps", label: "Emploi du temps", icon: CalendarClock, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "notes", label: "Notes", icon: GraduationCap, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "releves", label: "Relevés & Attestations", icon: FileText, roles: ["scolarite", "chef", "promoteur"] },
  { key: "paiements", label: "Paiements", icon: Wallet, roles: ["scolarite", "chef", "promoteur"] },
  { key: "comportement", label: "Comportement", icon: AlertTriangle, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "progression", label: "Suivi des cours", icon: ClipboardList, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "stages", label: "Stages & Insertion", icon: Briefcase, roles: ["scolarite", "chef", "promoteur"] },
  { key: "talents", label: "Talents & Suggestions", icon: Star, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "agenda", label: "Agenda académique", icon: Calendar, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "recherche", label: "Recherche globale", icon: Search, roles: ["formateur", "scolarite", "chef", "promoteur"] },
  { key: "rapports", label: "Rapports MINEFOP", icon: BarChart3, roles: ["chef", "promoteur"] },
  { key: "journal", label: "Journal d'activité", icon: History, roles: ["chef", "promoteur"] },
  { key: "parametres", label: "Paramètres", icon: Settings, roles: ["chef", "promoteur"] },
];

export default function App() {
  const [role, setRole] = useState(null);
  const [tab, setTab] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [apprenants, setApprenants] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [notes, setNotes] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [evenements, setEvenements] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [seances, setSeances] = useState([]);
  const [mentions, setMentions] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [appels, setAppels] = useState([]);
  const [creneaux, setCreneaux] = useState([]);
  const [stages, setStages] = useState([]);
  const [journal, setJournal] = useState([]);
  const [contrats, setContrats] = useState([]);
  const [conformite, setConformite] = useState([]);
  const [monIdentite, setMonIdentite] = useState(null);

  useEffect(() => {
    (async () => {
      const [c, a, f, n, i, e, p, s, m, sg, ap, cr, st, jr, ct, cf] = await Promise.all([
        loadKey("config", DEFAULT_CONFIG),
        loadKey("apprenants", []),
        loadKey("formateurs", []),
        loadKey("notes", []),
        loadKey("incidents", []),
        loadKey("evenements", []),
        loadKey("paiements", []),
        loadKey("seances", []),
        loadKey("mentions", []),
        loadKey("suggestions", []),
        loadKey("appels", []),
        loadKey("creneaux", []),
        loadKey("stages", []),
        loadKey("journal", []),
        loadKey("contrats", []),
        loadKey("conformite", []),
      ]);
      setConfig(c); setApprenants(a); setFormateurs(f); setNotes(n); setIncidents(i); setEvenements(e); setPaiements(p);
      setSeances(s); setMentions(m); setSuggestions(sg); setAppels(ap); setCreneaux(cr); setStages(st); setJournal(jr); setContrats(ct); setConformite(cf);
      setLoading(false);
    })();
  }, []);

  const store = {
    config, setConfig: (v) => { setConfig(v); saveKey("config", v); },
    apprenants, setApprenants: (v) => { setApprenants(v); saveKey("apprenants", v); },
    formateurs, setFormateurs: (v) => { setFormateurs(v); saveKey("formateurs", v); },
    notes, setNotes: (v) => { setNotes(v); saveKey("notes", v); },
    incidents, setIncidents: (v) => { setIncidents(v); saveKey("incidents", v); },
    evenements, setEvenements: (v) => { setEvenements(v); saveKey("evenements", v); },
    paiements, setPaiements: (v) => { setPaiements(v); saveKey("paiements", v); },
    seances, setSeances: (v) => { setSeances(v); saveKey("seances", v); },
    mentions, setMentions: (v) => { setMentions(v); saveKey("mentions", v); },
    suggestions, setSuggestions: (v) => { setSuggestions(v); saveKey("suggestions", v); },
    appels, setAppels: (v) => { setAppels(v); saveKey("appels", v); },
    creneaux, setCreneaux: (v) => { setCreneaux(v); saveKey("creneaux", v); },
    stages, setStages: (v) => { setStages(v); saveKey("stages", v); },
    journal, setJournal: (v) => { setJournal(v); saveKey("journal", v); },
    contrats, setContrats: (v) => { setContrats(v); saveKey("contrats", v); },
    conformite, setConformite: (v) => { setConformite(v); saveKey("conformite", v); },
  };

  if (loading) {
    return <div className="bg-[#F7F5F0] flex items-center justify-center text-stone-400 text-sm py-20">Chargement des données…</div>;
  }
  if (!role) return (
    <Login
      config={config}
      onLogin={(r) => { setRole(r); enregistrerActivite(store, r, "Connexion", `Connexion en tant que ${ROLES[r].label}`); }}
      onResetCodes={() => store.setConfig({ ...config, accessCodes: DEFAULT_CONFIG.accessCodes })}
    />
  );

  const visibleNav = NAV.filter((n) => n.roles.includes(role));

  return (
    <div style={{ position: "fixed", inset: 0, overflowY: "auto", WebkitOverflowScrolling: "touch" }} className="bg-[#F7F5F0]">
    <BrandStyles />
    <div className="app-shell" style={{ fontFamily: "Inter, sans-serif" }}>
      <aside className="no-print app-sidebar bg-[#1B4332] text-white flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-white/10">
          <p className="text-[10px] uppercase tracking-wide text-[#C89B3C] mb-1">Centre sous tutelle MINEFOP</p>
          <img src={LOGO_CESAME} alt="Logo" className="h-9 mb-2 rounded" />
          <p className="font-serif text-base leading-tight">{config.etablissementNom}</p>
          <p className="text-xs text-white/50 mt-0.5">{config.anneeAcademique}</p>
        </div>
        <nav className="app-nav flex-1 py-2">
          {visibleNav.map((n) => (
            <button key={n.key} onClick={() => setTab(n.key)}
              className={`app-nav-item transition-colors ${tab === n.key ? "bg-white/10 text-[#C89B3C] font-medium" : "text-white/75 hover:bg-white/5"}`}>
              <n.icon size={16} /> {n.label}
            </button>
          ))}
        </nav>
        <div className="app-footer px-5 py-3 border-t border-white/10">
          <div>
            <p className="app-footer-label text-xs text-white/50 mb-1">Connecté comme</p>
            <Badge color="#C89B3C">{ROLES[role].label}</Badge>
          </div>
          <button onClick={() => setRole(null)} className="app-logout-btn text-white/60 hover:text-white"><LogOut size={16} /></button>
        </div>
      </aside>
      <main className="flex-1">
        <div className="app-main-content max-w-5xl mx-auto">
          {tab === "dashboard" && <Dashboard store={store} role={role} monIdentite={monIdentite} setMonIdentite={setMonIdentite} />}
          {tab === "apprenants" && <ApprenantsView store={store} role={role} />}
          {tab === "appel" && <AppelView store={store} role={role} />}
          {tab === "formateurs" && <FormateursView store={store} role={role} />}
          {tab === "contrats" && <ContratsView store={store} role={role} />}
          {tab === "conformite" && <ConformiteView store={store} role={role} />}
          {tab === "emploi_temps" && <EmploiTempsView store={store} role={role} />}
          {tab === "notes" && <NotesView store={store} role={role} />}
          {tab === "releves" && <RelevesView store={store} role={role} />}
          {tab === "paiements" && <PaiementsView store={store} role={role} />}
          {tab === "comportement" && <ComportementView store={store} role={role} />}
          {tab === "progression" && <ProgressionView store={store} role={role} />}
          {tab === "stages" && <StagesView store={store} role={role} />}
          {tab === "talents" && <TalentsView store={store} role={role} />}
          {tab === "agenda" && <AgendaView store={store} role={role} />}
          {tab === "recherche" && <RechercheView store={store} role={role} />}
          {tab === "rapports" && <RapportsView store={store} role={role} />}
          {tab === "journal" && <JournalView store={store} role={role} />}
          {tab === "parametres" && <ParametresView store={store} role={role} />}
        </div>
      </main>
    </div>
    </div>
  );
}

/* ============================================================
   ESPACE PERSONNALISÉ FORMATEUR
   ============================================================ */
function EspaceFormateur({ store, monIdentite, setMonIdentite }) {
  const { formateurs, seances, creneaux, config, conformite, apprenants } = store;
  const moiCourant = todayISO().slice(0, 7);

  if (!monIdentite) {
    return (
      <div>
        <PageHeader title="Tableau de bord" subtitle="Formateur" />
        <Card className="p-6 max-w-md">
          <p className="text-sm text-stone-600 mb-3">Pour personnaliser ton espace (tes séances, tes créneaux, tes obligations du mois), indique qui tu es :</p>
          <Field label="Je suis...">
            <select className={inputCls} onChange={(e) => setMonIdentite(e.target.value || null)} defaultValue="">
              <option value="">— Choisir mon nom —</option>
              {formateurs.map(f => <option key={f.id} value={f.id}>{f.nom} {f.prenom}</option>)}
            </select>
          </Field>
          <p className="text-xs text-stone-400 mt-3">Ce choix n'est valable que pour cette session — il n'affecte personne d'autre.</p>
        </Card>
      </div>
    );
  }

  const moi = formateurs.find(f => f.id === monIdentite);
  const mesSeances = [...seances].filter(s => s.formateurId === monIdentite).sort((a, b) => b.date.localeCompare(a.date));
  const mesCreneaux = creneaux.filter(c => c.formateurId === monIdentite);
  const maConformite = conformite.find(c => c.formateurId === monIdentite && c.mois === moiCourant) || {};
  const items = [
    ["exposeRealise", "Exposé mensuel réalisé"],
    ["casPratiqueRealise", "Cas pratique tenu"],
    ["notesRenduesDelai", "Notes rendues dans les délais"],
    ["rapportMensuelRendu", "Fiche de rapport mensuel rendue"],
  ];

  return (
    <div>
      <PageHeader title={`Bonjour, ${moi?.nom} ${moi?.prenom}`} subtitle="Ton espace personnel"
        action={<Btn variant="ghost" small onClick={() => setMonIdentite(null)}><RotateCcw size={13} /> Ce n'est pas moi</Btn>} />

      <div className="stats-grid-4 mb-6">
        <Card className="p-4"><p className="text-2xl font-serif text-[#1B4332]">{mesSeances.length}</p><p className="text-xs text-stone-500 mt-1">Séances déclarées (total)</p></Card>
        <Card className="p-4"><p className="text-2xl font-serif text-stone-700">{mesCreneaux.length}</p><p className="text-xs text-stone-500 mt-1">Créneaux hebdomadaires</p></Card>
        <Card className="p-4"><p className="text-2xl font-serif text-stone-700">{(moi?.matiereIds || []).length}</p><p className="text-xs text-stone-500 mt-1">Matière(s) enseignée(s)</p></Card>
        <Card className="p-4"><Badge color={items.every(([k]) => maConformite[k]) ? "#2F6F4E" : "#C89B3C"}>{items.every(([k]) => maConformite[k]) ? "Conforme ce mois" : "À compléter"}</Badge></Card>
      </div>

      <div className="form-grid-2 mb-4">
        <Card className="p-5">
          <h3 className="font-serif text-base mb-3">Mes obligations du mois</h3>
          <div className="space-y-2">
            {items.map(([champ, label]) => (
              <div key={champ} className="flex items-center justify-between text-sm">
                <span className="text-stone-600">{label}</span>
                {maConformite[champ] ? <Badge color="#2F6F4E">Fait</Badge> : <Badge color="#B3402E">À faire</Badge>}
              </div>
            ))}
          </div>
          <p className="text-xs text-stone-400 mt-3">Coché par la scolarité/direction dans le module Conformité formateurs.</p>
        </Card>
        <Card className="p-5">
          <h3 className="font-serif text-base mb-3">Mes prochains créneaux</h3>
          {mesCreneaux.length ? (
            <ul className="space-y-2">
              {mesCreneaux.map(c => (
                <li key={c.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700">{c.jour}</span>
                  <span className="text-stone-500 font-mono text-xs">{c.heureDebut} – {c.heureFin}</span>
                </li>
              ))}
            </ul>
          ) : <Empty icon={CalendarClock} text="Aucun créneau renseigné" />}
        </Card>
      </div>

      <Card className="p-5">
        <h3 className="font-serif text-base mb-3">Mes dernières séances déclarées</h3>
        {mesSeances.length ? (
          <ul className="space-y-2">
            {mesSeances.slice(0, 8).map(s => (
              <li key={s.id} className="flex items-center justify-between text-sm border-b border-stone-100 pb-2">
                <span className="text-stone-700">{config.filieres.find(f => f.id === s.filiereId)?.nom || "—"} {s.contenu ? `— ${s.contenu.slice(0, 60)}` : ""}</span>
                <span className="text-xs text-stone-400">{s.date}</span>
              </li>
            ))}
          </ul>
        ) : <Empty icon={ClipboardList} text="Aucune séance déclarée pour l'instant" />}
      </Card>
    </div>
  );
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h2 className="font-serif text-2xl text-stone-800">{title}</h2>
        {subtitle && <p className="text-stone-500 text-sm mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function Dashboard({ store, role, monIdentite, setMonIdentite }) {
  const { apprenants, formateurs, evenements, config, incidents, notes, seances } = store;
  const upcoming = [...evenements].filter(e => e.dateDebut >= todayISO()).sort((a, b) => a.dateDebut.localeCompare(b.dateDebut)).slice(0, 5);
  const parFiliere = config.filieres.map(f => ({ nom: f.nom, effectif: apprenants.filter(a => a.filiereId === f.id).length }));

  const moisPrecedent = useMemo(() => plagesMoisPrecedent(), []);
  const majors = useMemo(() => {
    const resultats = apprenants.map(a => {
      const { toutes } = matieresPourFiliere(config, a.filiereId);
      const mine = notes.filter(n => n.apprenantId === a.id && n.date >= moisPrecedent.debut && n.date <= moisPrecedent.fin && toutes.some(m => m.id === n.matiereId));
      if (!mine.length) return null;
      const moyenne = moyennePonderee(mine, config.matieres);
      return moyenne === null ? null : { apprenant: a, moyenne };
    }).filter(Boolean);
    return resultats.sort((a, b) => b.moyenne - a.moyenne).slice(0, 3);
  }, [apprenants, notes, config, moisPrecedent]);

  const tendanceCours = useMemo(() => {
    const mois = derniers6Mois();
    seances.forEach(s => {
      const cle = String(s.date).slice(0, 7);
      const bucket = mois.find(m => m.cle === cle);
      if (bucket) { if (s.present) bucket.present++; else bucket.absent++; }
    });
    return mois;
  }, [seances]);

  const stats = [
    { label: "Apprenants inscrits", value: apprenants.length, icon: Users, color: "#1B4332" },
    { label: "Formateurs", value: formateurs.length, icon: BookOpen, color: "#4A5859" },
    { label: "Filières", value: config.filieres.length, icon: Building2, color: "#C89B3C" },
    { label: "Incidents (30 j)", value: incidents.filter(i => i.date >= todayISO(new Date(Date.now() - 30 * 864e5))).length, icon: AlertTriangle, color: "#B3402E" },
  ];

  if (role === "formateur") {
    return <EspaceFormateur store={store} monIdentite={monIdentite} setMonIdentite={setMonIdentite} />;
  }

  return (
    <div>
      <PageHeader title="Tableau de bord" subtitle={`Vue d'ensemble — ${ROLES[role].label}`} />
      <div className="stats-grid-4 mb-6">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <s.icon size={18} color={s.color} />
            <p className="text-2xl font-serif mt-2 text-stone-800">{s.value}</p>
            <p className="text-xs text-stone-500 mt-1">{s.label}</p>
          </Card>
        ))}
      </div>
      <div className="form-grid-2 mb-4">
        <Card className="p-5">
          <h3 className="font-serif text-base mb-4 text-stone-700">Effectifs par filière</h3>
          {parFiliere.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={parFiliere}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="nom" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="effectif" fill="#1B4332" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty icon={Building2} text="Aucune filière renseignée" />}
        </Card>
        <Card className="p-5">
          <h3 className="font-serif text-base mb-4 text-stone-700 flex items-center gap-2"><Bell size={15} /> Activités majeures prévues</h3>
          {upcoming.length ? (
            <ul className="space-y-3">
              {upcoming.map(e => (
                <li key={e.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700">{e.titre}</span>
                  <span className="text-stone-400 text-xs">{e.dateDebut}</span>
                </li>
              ))}
            </ul>
          ) : <Empty icon={Calendar} text="Aucun événement à venir" />}
        </Card>
      </div>
      <div className="form-grid-2 mb-4">
        <Card className="p-5">
          <h3 className="font-serif text-base mb-1 text-stone-700 flex items-center gap-2"><Star size={15} className="text-[#C89B3C]" /> Majors du mois dernier</h3>
          <p className="text-xs text-stone-400 mb-4 capitalize">{moisPrecedent.label}</p>
          {majors.length ? (
            <ul className="space-y-3">
              {majors.map((m, i) => (
                <li key={m.apprenant.id} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#1B4332] text-white text-xs flex items-center justify-center font-medium">{i + 1}</span>
                    <span className="text-stone-700">{m.apprenant.nom} {m.apprenant.prenom}</span>
                  </span>
                  <span className="font-mono text-stone-600">{m.moyenne.toFixed(2)}/20</span>
                </li>
              ))}
            </ul>
          ) : <Empty icon={Star} text="Aucune note sur le mois précédent" />}
        </Card>
        <Card className="p-5">
          <h3 className="font-serif text-base mb-4 text-stone-700 flex items-center gap-2"><ClipboardList size={15} /> Progression des cours — tendance</h3>
          {seances.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={tendanceCours}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="present" name="Séances tenues" stackId="a" fill="#2F6F4E" radius={[0, 0, 0, 0]} />
                <Bar dataKey="absent" name="Formateur absent" stackId="a" fill="#B3402E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <Empty icon={ClipboardList} text="Aucune séance déclarée pour l'instant" />}
        </Card>
      </div>
    </div>
  );
}

/* ============================================================
   APPRENANTS (SCOLARITÉ)
   ============================================================ */
function ApprenantsView({ store, role }) {
  const { apprenants, setApprenants, config } = store;
  const canEdit = ["scolarite", "chef", "promoteur"].includes(role) && role !== "promoteur";
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [ficheApprenant, setFicheApprenant] = useState(null);

  const filtered = apprenants.filter(a => `${a.nom} ${a.prenom} ${a.matricule}`.toLowerCase().includes(q.toLowerCase()));

  function save(data) {
    if (data.id) { setApprenants(apprenants.map(a => a.id === data.id ? data : a)); enregistrerActivite(store, role, "Modification apprenant", `${data.nom} ${data.prenom} (${data.matricule})`); }
    else { setApprenants([...apprenants, { ...data, id: uid() }]); enregistrerActivite(store, role, "Inscription apprenant", `${data.nom} ${data.prenom} (${data.matricule})`); }
    setShowForm(false); setEditing(null);
  }
  function remove(id) {
    const a = apprenants.find(x => x.id === id);
    setApprenants(apprenants.filter(a => a.id !== id));
    if (a) enregistrerActivite(store, role, "Suppression apprenant", `${a.nom} ${a.prenom} (${a.matricule})`);
  }
  function importRows(rows) { setApprenants([...apprenants, ...rows]); enregistrerActivite(store, role, "Import apprenants", `${rows.length} apprenant(s) importé(s)`); setShowImport(false); }

  return (
    <div>
      <PageHeader title="Scolarité — Apprenants" subtitle={`${apprenants.length} apprenant(s) inscrit(s)`}
        action={canEdit && (
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => setShowImport(true)}><Upload size={15} /> Importer Excel</Btn>
            <Btn onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={15} /> Inscrire</Btn>
          </div>
        )} />
      <div className="mb-4 relative max-w-xs">
        <Search size={15} className="absolute left-3 top-2.5 text-stone-400" />
        <input className={`${inputCls} pl-8`} placeholder="Rechercher un apprenant…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card className="overflow-hidden">
        {filtered.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Matricule</th>
                <th className="text-left px-4 py-3">Nom & prénom</th>
                <th className="text-left px-4 py-3">Filière</th>
                <th className="text-left px-4 py-3">Statut</th>
                <th className="text-left px-4 py-3">Photos</th>
                {canEdit && <th className="px-4 py-3"></th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map(a => (
                <tr key={a.id} className="border-t border-stone-100 hover:bg-stone-50">
                  <td className="px-4 py-3 font-mono text-xs text-stone-500 cursor-pointer" onClick={() => setFicheApprenant(a)}>{a.matricule}</td>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => setFicheApprenant(a)}>{a.nom} {a.prenom}</td>
                  <td className="px-4 py-3 text-stone-600 cursor-pointer" onClick={() => setFicheApprenant(a)}>{config.filieres.find(f => f.id === a.filiereId)?.nom || "—"}</td>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => setFicheApprenant(a)}><Badge color={STATUT_COLORS[a.statut] || "#4A5859"}>{a.statut}</Badge></td>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => setFicheApprenant(a)}>
                    {a.photosDeposees ? <Badge color="#2F6F4E">Déposées</Badge> : <Badge color="#C89B3C">Manquantes</Badge>}
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setEditing(a); setShowForm(true); }} className="text-stone-400 hover:text-stone-700 mr-2"><Pencil size={14} /></button>
                      <button onClick={() => remove(a.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={Users} text="Aucun apprenant trouvé" />}
      </Card>

      {canEdit && <DoublonsApprenantsCard store={store} role={role} />}

      {ficheApprenant && (
        <FicheApprenantModal apprenant={ficheApprenant} store={store} onClose={() => setFicheApprenant(null)} />
      )}
      {showForm && (
        <ApprenantForm data={editing} filieres={config.filieres} classes={config.classes} apprenants={apprenants} config={config}
          onSave={save} onClose={() => { setShowForm(false); setEditing(null); }} />
      )}
      {showImport && (
        <ImportExcelModal filieres={config.filieres} classes={config.classes} existants={apprenants}
          onImport={importRows} onClose={() => setShowImport(false)} />
      )}
    </div>
  );
}

/* ---------- IMPORT EXCEL ---------- */
const CHAMPS_CIBLES = [
  { key: "matricule", label: "Matricule", required: false },
  { key: "nom", label: "Nom", required: true },
  { key: "prenom", label: "Prénom", required: true },
  { key: "sexe", label: "Sexe", required: false },
  { key: "filiereNom", label: "Filière (nom)", required: false },
  { key: "classeNom", label: "Classe (nom)", required: false },
  { key: "telephone", label: "Téléphone", required: false },
  { key: "tuteur", label: "Contact tuteur", required: false },
];

function ImportExcelModal({ filieres, classes, existants, onImport, onClose }) {
  const [step, setStep] = useState(1); // 1: upload, 2: mapping/preview, 3: résultat
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [mapping, setMapping] = useState({});
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        if (!json.length) { setError("Le fichier semble vide."); return; }
        const hdrs = Object.keys(json[0]);
        setHeaders(hdrs);
        setRows(json);
        // auto-mapping par ressemblance de nom de colonne
        const auto = {};
        CHAMPS_CIBLES.forEach(c => {
          const found = hdrs.find(h => h.toLowerCase().replace(/[^a-z]/g, "").includes(c.key.replace("Nom", "").toLowerCase()));
          if (found) auto[c.key] = found;
        });
        setMapping(auto);
        setStep(2);
      } catch (err) {
        setError("Impossible de lire ce fichier. Formats acceptés : .xlsx, .xls, .csv");
      }
    };
    reader.readAsBinaryString(file);
  }

  function findFiliereId(nom) {
    if (!nom) return "";
    const f = filieres.find(f => f.nom.toLowerCase().trim() === String(nom).toLowerCase().trim());
    return f?.id || "";
  }
  function findClasseId(nom, filiereId) {
    if (!nom) return "";
    const c = classes.find(c => c.nom.toLowerCase().trim() === String(nom).toLowerCase().trim() && (!filiereId || c.filiereId === filiereId));
    return c?.id || "";
  }

  function confirmImport() {
    if (!CHAMPS_CIBLES.filter(c => c.required).every(c => mapping[c.key])) { setError("Associe au minimum le Nom et le Prénom."); return; }
    const existingMatricules = new Set(existants.map(a => a.matricule).filter(Boolean));
    let ignores = 0;
    const nouveaux = [];
    rows.forEach(r => {
      const matricule = mapping.matricule ? String(r[mapping.matricule] || "").trim() : "";
      if (matricule && existingMatricules.has(matricule)) { ignores++; return; }
      const filiereId = findFiliereId(mapping.filiereNom ? r[mapping.filiereNom] : "");
      nouveaux.push({
        id: uid(),
        matricule: matricule || uid().slice(0, 6).toUpperCase(),
        nom: mapping.nom ? String(r[mapping.nom] || "").trim() : "",
        prenom: mapping.prenom ? String(r[mapping.prenom] || "").trim() : "",
        sexe: mapping.sexe ? String(r[mapping.sexe] || "M").trim().charAt(0).toUpperCase() : "M",
        filiereId,
        classeId: findClasseId(mapping.classeNom ? r[mapping.classeNom] : "", filiereId),
        telephone: mapping.telephone ? String(r[mapping.telephone] || "") : "",
        tuteur: mapping.tuteur ? String(r[mapping.tuteur] || "") : "",
        statut: "actif",
        dateInscription: todayISO(),
      });
      existingMatricules.add(matricule);
    });
    setResult({ total: rows.length, importes: nouveaux.length, ignores });
    onImport(nouveaux);
    setStep(3);
  }

  const requiredMapped = CHAMPS_CIBLES.filter(c => c.required).every(c => mapping[c.key]);

  return (
    <Modal title="Importer des apprenants depuis Excel" onClose={onClose}>
      {step === 1 && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center">
            <FileSpreadsheet size={28} className="mx-auto text-stone-400 mb-3" />
            <p className="text-sm text-stone-600 mb-3">Sélectionne ton fichier Excel (.xlsx, .xls) ou CSV</p>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-medium cursor-pointer hover:bg-[#153728]">
              <Upload size={15} /> Choisir un fichier
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
            </label>
          </div>
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
          <p className="text-xs text-stone-400">La première ligne de ton fichier doit contenir les en-têtes de colonnes (Nom, Prénom, Filière…).</p>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-stone-600">Fichier <span className="font-medium">{fileName}</span> — {rows.length} ligne(s) détectée(s). Associe chaque champ à une colonne :</p>
          <div className="form-grid-2">
            {CHAMPS_CIBLES.map(c => (
              <Field key={c.key} label={c.label + (c.required ? " *" : "")}>
                <select className={inputCls} value={mapping[c.key] || ""} onChange={(e) => setMapping({ ...mapping, [c.key]: e.target.value })}>
                  <option value="">— Ignorer —</option>
                  {headers.map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </Field>
            ))}
          </div>
          <div>
            <p className="text-xs text-stone-500 mb-2">Aperçu des 3 premières lignes :</p>
            <div className="overflow-x-auto border border-stone-200 rounded-lg">
              <table className="text-xs w-full">
                <thead className="bg-stone-50"><tr>{headers.map(h => <th key={h} className="px-2 py-1.5 text-left whitespace-nowrap">{h}</th>)}</tr></thead>
                <tbody>
                  {rows.slice(0, 3).map((r, i) => (
                    <tr key={i} className="border-t border-stone-100">{headers.map(h => <td key={h} className="px-2 py-1.5 whitespace-nowrap">{String(r[h])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {!requiredMapped && <p className="text-xs text-[#C89B3C]">Associe au minimum le Nom et le Prénom pour continuer.</p>}
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
          <p className="text-xs text-stone-400">Les filières et classes doivent déjà exister dans Paramètres pour être reconnues automatiquement — sinon elles seront laissées vides et modifiables ensuite.</p>
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
            <Btn onClick={confirmImport}><ArrowRight size={15} /> Importer {rows.length} ligne(s)</Btn>
          </div>
        </div>
      )}

      {step === 3 && result && (
        <div className="space-y-4 text-center py-4">
          <Check size={32} className="mx-auto text-[#2F6F4E]" />
          <p className="text-stone-700">Import terminé : <span className="font-medium">{result.importes}</span> apprenant(s) ajouté(s){result.ignores ? `, ${result.ignores} ignoré(s) (matricule déjà existant)` : ""}.</p>
          <Btn onClick={onClose}>Fermer</Btn>
        </div>
      )}
    </Modal>
  );
}

function DoublonsApprenantsCard({ store, role }) {
  const { apprenants } = store;
  const [choix, setChoix] = useState({});
  const [ignores, setIgnores] = useState([]);

  const paires = useMemo(() => detecterDoublonsApprenants(apprenants), [apprenants]);
  const visibles = paires.filter(p => !ignores.includes(`${p.a.id}|${p.b.id}`));
  if (!visibles.length) return null;

  function fusionner(pair) {
    const cle = `${pair.a.id}|${pair.b.id}`;
    const garderId = choix[cle] || pair.a.id;
    const supprimerId = garderId === pair.a.id ? pair.b.id : pair.a.id;
    fusionnerApprenants(store, garderId, supprimerId);
    enregistrerActivite(store, role, "Fusion d'apprenants", `Fiche fusionnée (doublon détecté)`);
  }

  return (
    <Card className="p-5 border-2 border-[#C89B3C] mt-6">
      <h3 className="font-serif text-base mb-1 flex items-center gap-2"><AlertTriangle size={16} className="text-[#C89B3C]" /> Doublons potentiels d'apprenants</h3>
      <p className="text-xs text-stone-400 mb-4">Ces fiches semblent désigner la même personne. Choisis laquelle garder puis fusionne — notes, paiements, incidents et présences seront basculés vers la fiche conservée.</p>
      <div className="space-y-3">
        {visibles.map((p) => {
          const cle = `${p.a.id}|${p.b.id}`;
          const garde = choix[cle] || p.a.id;
          return (
            <div key={cle} className="border border-stone-200 rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={garde === p.a.id} onChange={() => setChoix({ ...choix, [cle]: p.a.id })} /> {p.a.nom} {p.a.prenom} <span className="font-mono text-xs text-stone-400">({p.a.matricule})</span>
                </label>
                <span className="text-stone-300">vs</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={garde === p.b.id} onChange={() => setChoix({ ...choix, [cle]: p.b.id })} /> {p.b.nom} {p.b.prenom} <span className="font-mono text-xs text-stone-400">({p.b.matricule})</span>
                </label>
                <Badge color="#C89B3C">{Math.round(p.score * 100)}% similaires</Badge>
              </div>
              <div className="flex gap-2">
                <Btn variant="ghost" small onClick={() => setIgnores([...ignores, cle])}>Ce n'est pas un doublon</Btn>
                <Btn small onClick={() => fusionner(p)}><Check size={13} /> Fusionner</Btn>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function FicheApprenantModal({ apprenant, store, onClose }) {
  const { notes, config, incidents, paiements } = store;
  const filiere = config.filieres.find(f => f.id === apprenant.filiereId);

  const evolution = useMemo(() => {
    const mine = notes.filter(n => n.apprenantId === apprenant.id).sort((a, b) => a.date.localeCompare(b.date));
    const parMois = {};
    mine.forEach(n => {
      const cle = String(n.date).slice(0, 7);
      if (!parMois[cle]) parMois[cle] = [];
      parMois[cle].push(n);
    });
    return Object.entries(parMois).map(([cle, ns]) => ({
      mois: cle.slice(5, 7) + "/" + cle.slice(2, 4),
      moyenne: Number((moyennePonderee(ns, config.matieres) ?? 0).toFixed(2)),
    }));
  }, [notes, apprenant.id, config.matieres]);

  const totalPaye = paiements.filter(p => p.apprenantId === apprenant.id).reduce((s, p) => s + Number(p.montant), 0);
  const nbIncidents = incidents.filter(i => i.apprenantId === apprenant.id).length;

  return (
    <Modal title={`Fiche apprenant — ${apprenant.nom} ${apprenant.prenom}`} onClose={onClose}>
      <div className="space-y-5">
        <div className="form-grid-2 text-sm">
          <p><span className="text-stone-500">Matricule :</span> <span className="font-mono">{apprenant.matricule}</span></p>
          <p><span className="text-stone-500">Filière :</span> {filiere?.nom || "—"}</p>
          <p><span className="text-stone-500">Statut :</span> <Badge color={STATUT_COLORS[apprenant.statut]}>{apprenant.statut}</Badge></p>
          <p><span className="text-stone-500">Date de naissance :</span> {apprenant.dateNaissance || "—"}</p>
          <p><span className="text-stone-500">Téléphone :</span> {apprenant.telephone || "—"}</p>
          <p><span className="text-stone-500">Quartier :</span> {apprenant.quartierResidence || "—"}</p>
        </div>

        <div className="stats-grid-4 gap-3">
          <Card className="p-3 text-center"><p className="text-lg font-serif text-[#1B4332]">{totalPaye.toLocaleString("fr-FR")}</p><p className="text-xs text-stone-500">FCFA versés</p></Card>
          <Card className="p-3 text-center"><p className="text-lg font-serif text-[#B3402E]">{nbIncidents}</p><p className="text-xs text-stone-500">Incident(s)</p></Card>
          <Card className="p-3 text-center"><p className="text-lg font-serif text-stone-700">{evolution.length}</p><p className="text-xs text-stone-500">Mois évalués</p></Card>
          <Card className="p-3 text-center"><p className="text-lg font-serif text-stone-700">{evolution.length ? evolution[evolution.length - 1].moyenne : "—"}</p><p className="text-xs text-stone-500">Dernière moyenne</p></Card>
        </div>

        <div>
          <p className="text-sm font-medium text-stone-700 mb-2">Évolution de la moyenne mensuelle</p>
          {evolution.length > 1 ? (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={evolution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                <XAxis dataKey="mois" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 20]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="moyenne" stroke="#1B4332" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : <p className="text-sm text-stone-400">Pas encore assez de notes réparties sur plusieurs mois pour tracer une évolution.</p>}
        </div>
      </div>
    </Modal>
  );
}

function ApprenantForm({ data, filieres, classes, apprenants, config, onSave, onClose }) {
  const filiereParDefaut = filieres[0]?.id || "";
  const [f, setF] = useState(data || {
    matricule: genererMatricule(config, filieres.find(fi => fi.id === filiereParDefaut), apprenants),
    nom: "", prenom: "", sexe: "M", dateNaissance: "", lieuNaissance: "",
    filiereId: filiereParDefaut, classeId: "", telephone: "", tuteur: "",
    quartierResidence: "", dernierDiplome: "", derniereClasseFrequentee: "",
    photosDeposees: false, statut: "actif", dateInscription: todayISO(),
  });
  const isNew = !data;
  const filiereActuelle = filieres.find(fi => fi.id === f.filiereId);
  const classesFiliere = classes.filter(c => c.filiereId === f.filiereId);
  const labelGroupe = filiereActuelle?.type === "courte" ? "Session" : "Classe / Groupe";

  function changerFiliere(filiereId) {
    const nf = filieres.find(fi => fi.id === filiereId);
    setF({
      ...f, filiereId, classeId: "",
      matricule: isNew ? genererMatricule(config, nf, apprenants) : f.matricule,
    });
  }

  return (
    <Modal title={data ? "Modifier l'apprenant" : "Inscrire un apprenant"} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-4">
        <div className="form-section">
          <p className="form-section-title"><User size={14} /> Identité</p>
          <div className="form-grid-2">
            <Field label="Matricule (auto-généré)" help="Généré automatiquement : Ville + Section + Année + Abréviation de la filière + numéro d'ordre. Modifiable si besoin.">
              <input className={`${inputCls} font-mono bg-white`} value={f.matricule} onChange={(e) => setF({ ...f, matricule: e.target.value })} required />
            </Field>
            <Field label="Sexe">
              <select className={inputCls} value={f.sexe} onChange={(e) => setF({ ...f, sexe: e.target.value })}>
                <option value="M">Masculin</option><option value="F">Féminin</option>
              </select>
            </Field>
            <Field label="Nom"><input className={inputCls} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} required /></Field>
            <Field label="Prénom"><input className={inputCls} value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} required /></Field>
            <Field label="Date de naissance"><input type="date" className={inputCls} value={f.dateNaissance} onChange={(e) => setF({ ...f, dateNaissance: e.target.value })} /></Field>
            <Field label="Lieu de naissance"><input className={inputCls} value={f.lieuNaissance} onChange={(e) => setF({ ...f, lieuNaissance: e.target.value })} /></Field>
          </div>
        </div>

        <div className="form-section">
          <p className="form-section-title"><GraduationCap size={14} /> Parcours scolaire</p>
          <div className="form-grid-2">
            <Field label="Dernier diplôme obtenu"><input className={inputCls} placeholder="Ex : CEP, BEPC, Probatoire…" value={f.dernierDiplome} onChange={(e) => setF({ ...f, dernierDiplome: e.target.value })} /></Field>
            <Field label="Dernière classe fréquentée"><input className={inputCls} placeholder="Ex : 3e, Tle A4…" value={f.derniereClasseFrequentee} onChange={(e) => setF({ ...f, derniereClasseFrequentee: e.target.value })} /></Field>
          </div>
        </div>

        <div className="form-section">
          <p className="form-section-title"><BookOpen size={14} /> Formation</p>
          <div className="form-grid-2">
            <Field label="Filière">
              <select className={inputCls} value={f.filiereId} onChange={(e) => changerFiliere(e.target.value)}>
                {filieres.map(x => <option key={x.id} value={x.id}>{x.nom} ({x.type === "courte" ? `courte, ${x.dureeMois} mois` : "longue, 1 an"})</option>)}
              </select>
            </Field>
            <Field label={labelGroupe}>
              <select className={inputCls} value={f.classeId} onChange={(e) => setF({ ...f, classeId: e.target.value })}>
                <option value="">—</option>
                {classesFiliere.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
              </select>
            </Field>
          </div>
        </div>

        <div className="form-section">
          <p className="form-section-title"><MapPin size={14} /> Contact & résidence</p>
          <div className="form-grid-2">
            <Field label="Quartier de résidence"><input className={inputCls} value={f.quartierResidence} onChange={(e) => setF({ ...f, quartierResidence: e.target.value })} /></Field>
            <Field label="Téléphone"><input className={inputCls} value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} /></Field>
            <Field label="Contact tuteur"><input className={inputCls} value={f.tuteur} onChange={(e) => setF({ ...f, tuteur: e.target.value })} /></Field>
            <Field label="Statut">
              <select className={inputCls} value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })}>
                <option value="actif">Actif</option><option value="suspendu">Suspendu</option><option value="exclu">Exclu</option><option value="diplome">Diplômé / Sorti</option>
              </select>
            </Field>
            <Field label="Date d'inscription"><input type="date" className={inputCls} value={f.dateInscription} onChange={(e) => setF({ ...f, dateInscription: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 mt-3 text-sm text-stone-600 cursor-pointer bg-white rounded-lg border border-stone-200 px-3 py-2">
            <input type="checkbox" checked={f.photosDeposees} onChange={(e) => setF({ ...f, photosDeposees: e.target.checked })} className="w-4 h-4" />
            <ImageIcon size={14} /> A déposé ses 4 photos d'identité (demi-format)
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   FORMATEURS
   ============================================================ */
function FormateursView({ store, role }) {
  const { formateurs, setFormateurs, config } = store;
  const canEdit = ["chef", "promoteur"].includes(role);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  function save(data) {
    if (data.id) setFormateurs(formateurs.map(x => x.id === data.id ? data : x));
    else setFormateurs([...formateurs, { ...data, id: uid() }]);
    setShowForm(false); setEditing(null);
  }
  function remove(id) { setFormateurs(formateurs.filter(x => x.id !== id)); }

  return (
    <div>
      <PageHeader title="Formateurs" subtitle={`${formateurs.length} formateur(s)`}
        action={canEdit && <Btn onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={15} /> Ajouter</Btn>} />
      <Card className="overflow-hidden">
        {formateurs.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Matricule</th>
                <th className="text-left px-4 py-3">Nom & prénom</th>
                <th className="text-left px-4 py-3">Spécialité</th>
                <th className="text-left px-4 py-3">Statut</th>
                <th className="text-left px-4 py-3">Matières</th>
                {canEdit && <th></th>}
              </tr>
            </thead>
            <tbody>
              {formateurs.map(fo => (
                <tr key={fo.id} className="border-t border-stone-100 hover:bg-stone-50">
                  <td className="px-4 py-3 font-mono text-xs text-stone-500">{fo.matricule || "—"}</td>
                  <td className="px-4 py-3">{fo.nom} {fo.prenom}</td>
                  <td className="px-4 py-3 text-stone-600">{fo.specialite}</td>
                  <td className="px-4 py-3"><Badge color={STATUT_COLORS[fo.statut]}>{fo.statut}</Badge></td>
                  <td className="px-4 py-3 text-stone-500 text-xs">{(fo.matiereIds || []).map(id => config.matieres.find(m => m.id === id)?.nom).filter(Boolean).join(", ") || "—"}</td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setEditing(fo); setShowForm(true); }} className="text-stone-400 hover:text-stone-700 mr-2"><Pencil size={14} /></button>
                      <button onClick={() => remove(fo.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={BookOpen} text="Aucun formateur enregistré" />}
      </Card>
      {showForm && <FormateurForm data={editing} matieres={config.matieres} config={config} formateurs={formateurs} onSave={save} onClose={() => { setShowForm(false); setEditing(null); }} />}
    </div>
  );
}

function FormateurForm({ data, matieres, config, formateurs, onSave, onClose }) {
  const [f, setF] = useState(data || { matricule: genererMatriculeFormateur(config, formateurs), nom: "", prenom: "", specialite: "", statut: "permanent", telephone: "", matiereIds: [] });
  function toggleMatiere(id) {
    setF({ ...f, matiereIds: f.matiereIds.includes(id) ? f.matiereIds.filter(x => x !== id) : [...f.matiereIds, id] });
  }
  return (
    <Modal title={data ? "Modifier le formateur" : "Ajouter un formateur"} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <div className="form-grid-2">
          <Field label="Matricule (auto-généré)"><input className={`${inputCls} font-mono bg-stone-50`} value={f.matricule} onChange={(e) => setF({ ...f, matricule: e.target.value })} /></Field>
          <Field label="Statut">
            <select className={inputCls} value={f.statut} onChange={(e) => setF({ ...f, statut: e.target.value })}>
              <option value="permanent">Permanent</option><option value="vacataire">Vacataire</option>
            </select>
          </Field>
          <Field label="Nom"><input className={inputCls} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} required /></Field>
          <Field label="Prénom"><input className={inputCls} value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} required /></Field>
          <Field label="Spécialité"><input className={inputCls} value={f.specialite} onChange={(e) => setF({ ...f, specialite: e.target.value })} /></Field>
          <Field label="Téléphone"><input className={inputCls} value={f.telephone} onChange={(e) => setF({ ...f, telephone: e.target.value })} /></Field>
        </div>
        <Field label="Matières enseignées">
          <div className="flex flex-wrap gap-2">
            {matieres.length ? matieres.map(m => (
              <button type="button" key={m.id} onClick={() => toggleMatiere(m.id)}
                className={`px-2.5 py-1 rounded-full text-xs border ${f.matiereIds.includes(m.id) ? "bg-[#1B4332] text-white border-[#1B4332]" : "border-stone-300 text-stone-600"}`}>
                {m.nom}
              </button>
            )) : <p className="text-xs text-stone-400">Aucune matière définie — ajoutez-en dans Paramètres.</p>}
          </div>
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   NOTES
   ============================================================ */
function NotesView({ store, role }) {
  const { notes, setNotes, apprenants, config, formateurs } = store;
  const [showForm, setShowForm] = useState(false);
  const [selectedApprenant, setSelectedApprenant] = useState("");

  function save(n) { setNotes([...notes, { ...n, id: uid() }]); setShowForm(false); }
  function remove(id) { setNotes(notes.filter(n => n.id !== id)); }

  const bulletin = useMemo(() => {
    if (!selectedApprenant) return null;
    const apprenant = apprenants.find(a => a.id === selectedApprenant);
    const { tronc, specifiques } = matieresPourFiliere(config, apprenant?.filiereId);
    const mine = notes.filter(n => n.apprenantId === selectedApprenant);
    const withNom = (n) => ({ ...n, matiereNom: config.matieres.find(m => m.id === n.matiereId)?.nom || "Matière inconnue", coef: config.matieres.find(m => m.id === n.matiereId)?.coefficient || 1 });
    const rowsTronc = mine.filter(n => tronc.some(m => m.id === n.matiereId)).map(withNom);
    const rowsSpe = mine.filter(n => specifiques.some(m => m.id === n.matiereId)).map(withNom);
    const idsClasses = new Set([...tronc, ...specifiques].map(m => m.id));
    const rowsAutres = mine.filter(n => !idsClasses.has(n.matiereId)).map(withNom);
    const moyenne = moyennePonderee(mine, config.matieres);
    return { rowsTronc, rowsSpe, rowsAutres, moyenne };
  }, [selectedApprenant, notes, config, apprenants]);

  return (
    <div>
      <PageHeader title="Notes & évaluations" subtitle="Saisie et consultation des résultats"
        action={<Btn onClick={() => setShowForm(true)}><Plus size={15} /> Saisir une note</Btn>} />

      <Card className="p-5 mb-6">
        <Field label="Consulter le bulletin d'un apprenant">
          <select className={inputCls} value={selectedApprenant} onChange={(e) => setSelectedApprenant(e.target.value)}>
            <option value="">— Choisir un apprenant —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom} ({a.matricule})</option>)}
          </select>
        </Field>
        {bulletin && (
          (bulletin.rowsTronc.length || bulletin.rowsSpe.length || bulletin.rowsAutres.length) ? (
            <div className="mt-4 space-y-4">
              {bulletin.rowsTronc.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-stone-500 mb-1">Tronc commun</p>
                  <table className="w-full text-sm">
                    <thead className="text-stone-500 text-xs uppercase"><tr><th className="text-left py-2">Matière</th><th className="text-left py-2">Type</th><th className="text-left py-2">Note/20</th><th className="text-left py-2">Coef.</th><th className="text-left py-2">Date</th></tr></thead>
                    <tbody>
                      {bulletin.rowsTronc.map(r => (
                        <tr key={r.id} className="border-t border-stone-100"><td className="py-2">{r.matiereNom}</td><td className="py-2 text-stone-500">{r.type}</td><td className="py-2 font-mono">{r.valeur}</td><td className="py-2">{r.coef}</td><td className="py-2 text-stone-400 text-xs">{r.date}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {bulletin.rowsSpe.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-stone-500 mb-1">Spécialité</p>
                  <table className="w-full text-sm">
                    <thead className="text-stone-500 text-xs uppercase"><tr><th className="text-left py-2">Matière</th><th className="text-left py-2">Type</th><th className="text-left py-2">Note/20</th><th className="text-left py-2">Coef.</th><th className="text-left py-2">Date</th></tr></thead>
                    <tbody>
                      {bulletin.rowsSpe.map(r => (
                        <tr key={r.id} className="border-t border-stone-100"><td className="py-2">{r.matiereNom}</td><td className="py-2 text-stone-500">{r.type}</td><td className="py-2 font-mono">{r.valeur}</td><td className="py-2">{r.coef}</td><td className="py-2 text-stone-400 text-xs">{r.date}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {bulletin.rowsAutres.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-stone-500 mb-1">Autres matières (non rattachées à cette filière)</p>
                  <table className="w-full text-sm">
                    <thead className="text-stone-500 text-xs uppercase"><tr><th className="text-left py-2">Matière</th><th className="text-left py-2">Type</th><th className="text-left py-2">Note/20</th><th className="text-left py-2">Coef.</th><th className="text-left py-2">Date</th></tr></thead>
                    <tbody>
                      {bulletin.rowsAutres.map(r => (
                        <tr key={r.id} className="border-t border-stone-100"><td className="py-2">{r.matiereNom}</td><td className="py-2 text-stone-500">{r.type}</td><td className="py-2 font-mono">{r.valeur}</td><td className="py-2">{r.coef}</td><td className="py-2 text-stone-400 text-xs">{r.date}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="text-right font-serif text-lg text-[#1B4332]">Moyenne pondérée : {bulletin.moyenne?.toFixed(2) ?? "—"}/20 · {mention(bulletin.moyenne)}</p>
            </div>
          ) : <p className="text-sm text-stone-400 mt-3">Aucune note enregistrée pour cet apprenant.</p>
        )}
      </Card>

      <Card className="overflow-hidden">
        {notes.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr><th className="text-left px-4 py-3">Apprenant</th><th className="text-left px-4 py-3">Matière</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Note</th><th className="text-left px-4 py-3">Date</th><th></th></tr>
            </thead>
            <tbody>
              {[...notes].reverse().slice(0, 50).map(n => (
                <tr key={n.id} className="border-t border-stone-100 hover:bg-stone-50">
                  <td className="px-4 py-3">{apprenants.find(a => a.id === n.apprenantId)?.nom || "—"} {apprenants.find(a => a.id === n.apprenantId)?.prenom || ""}</td>
                  <td className="px-4 py-3 text-stone-600">{config.matieres.find(m => m.id === n.matiereId)?.nom || "—"}</td>
                  <td className="px-4 py-3 text-stone-500">{n.type}</td>
                  <td className="px-4 py-3 font-mono">{n.valeur}/20</td>
                  <td className="px-4 py-3 text-stone-400 text-xs">{n.date}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => remove(n.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={GraduationCap} text="Aucune note saisie" />}
      </Card>

      {showForm && <NoteForm apprenants={apprenants} config={config} formateurs={formateurs} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  );
}

function NoteForm({ apprenants, config, onSave, onClose }) {
  const [f, setF] = useState({ apprenantId: "", matiereId: "", type: "devoir", valeur: "", date: todayISO() });
  const apprenantActuel = apprenants.find(a => a.id === f.apprenantId);
  const matieresDisponibles = apprenantActuel ? matieresPourFiliere(config, apprenantActuel.filiereId).toutes : config.matieres;
  return (
    <Modal title="Saisir une note" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, valeur: parseFloat(f.valeur) }); }} className="space-y-3">
        <Field label="Apprenant">
          <select className={inputCls} value={f.apprenantId} onChange={(e) => setF({ ...f, apprenantId: e.target.value, matiereId: "" })} required>
            <option value="">— Choisir —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom}</option>)}
          </select>
        </Field>
        <Field label="Matière">
          <select className={inputCls} value={f.matiereId} onChange={(e) => setF({ ...f, matiereId: e.target.value })} required disabled={!f.apprenantId}>
            <option value="">{f.apprenantId ? "— Choisir —" : "Choisis d'abord un apprenant"}</option>
            {matieresDisponibles.map(m => <option key={m.id} value={m.id}>{m.nom} (coef. {m.coefficient}) {m.troncCommun ? "· tronc commun" : "· spécialité"}</option>)}
          </select>
        </Field>
        <div className="form-grid-3">
          <Field label="Type">
            <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
              <option value="devoir">Devoir</option><option value="cc">Contrôle continu</option><option value="examen">Examen</option>
            </select>
          </Field>
          <Field label="Note /20"><input type="number" min="0" max="20" step="0.25" className={inputCls} value={f.valeur} onChange={(e) => setF({ ...f, valeur: e.target.value })} required /></Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave({ ...f, valeur: parseFloat(f.valeur) }); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   PAIEMENTS
   ============================================================ */
const TYPES_FRAIS = [
  { key: "inscription", label: "Frais d'inscription" },
  { key: "tranche1", label: "1ère tranche" },
  { key: "tranche2", label: "2e tranche" },
  { key: "tranche3", label: "3e tranche" },
  { key: "examen", label: "Frais d'examen" },
  { key: "autre", label: "Autre" },
];
const MODES_PAIEMENT = ["Espèces", "Mobile Money", "Virement bancaire", "Chèque"];

function PaiementsView({ store, role }) {
  const { paiements, setPaiements, apprenants, config } = store;
  const canEdit = ["scolarite", "chef"].includes(role);
  const [showForm, setShowForm] = useState(false);
  const [q, setQ] = useState("");
  const [selectedApprenant, setSelectedApprenant] = useState(null);
  const [showInsolvables, setShowInsolvables] = useState(false);
  const [coupon, setCoupon] = useState(null);

  function save(p) {
    const numeroRecu = genererNumeroRecu(config, paiements);
    setPaiements([...paiements, { ...p, numeroRecu, id: uid() }]);
    const a = apprenants.find(x => x.id === p.apprenantId);
    enregistrerActivite(store, role, "Paiement enregistré", `Reçu ${numeroRecu} — ${Number(p.montant).toLocaleString("fr-FR")} FCFA — ${a?.nom || ""} ${a?.prenom || ""}`);
    setShowForm(false);
  }
  function remove(id) { setPaiements(paiements.filter(p => p.id !== id)); }

  const situations = useMemo(() => {
    return apprenants.map(a => {
      const frais = config.fraisParFiliere?.[a.filiereId];
      const du = frais?.total ? Number(frais.total) : 0;
      const paye = paiements.filter(p => p.apprenantId === a.id).reduce((s, p) => s + Number(p.montant), 0);
      const reste = Math.max(du - paye, 0);
      let statut = "impayé";
      if (du === 0) statut = "n/a";
      else if (reste === 0) statut = "soldé";
      else if (paye > 0) statut = "partiel";
      return { apprenant: a, du, paye, reste, statut };
    }).filter(s => `${s.apprenant.nom} ${s.apprenant.prenom} ${s.apprenant.matricule}`.toLowerCase().includes(q.toLowerCase()));
  }, [apprenants, paiements, config.fraisParFiliere, q]);

  const totalAttendu = situations.reduce((s, x) => s + x.du, 0);
  const totalEncaisse = situations.reduce((s, x) => s + x.paye, 0);
  const tauxRecouvrement = totalAttendu ? Math.round((totalEncaisse / totalAttendu) * 100) : 0;

  const STATUT_PAIEMENT_COLORS = { "soldé": "#2F6F4E", partiel: "#C89B3C", "impayé": "#B3402E", "n/a": "#a8a29e" };

  return (
    <div>
      <PageHeader title="Paiements de scolarité" subtitle="Suivi des frais par apprenant"
        action={canEdit && (
          <div className="flex gap-2">
            <Btn variant="outline" onClick={() => setShowInsolvables(true)}><FileWarning size={15} /> Fichier des insolvables</Btn>
            <Btn onClick={() => setShowForm(true)}><Plus size={15} /> Enregistrer un paiement</Btn>
          </div>
        )} />

      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card className="p-4">
          <TrendingUp size={18} color="#1B4332" />
          <p className="text-2xl font-serif mt-2 text-stone-800">{totalEncaisse.toLocaleString("fr-FR")} FCFA</p>
          <p className="text-xs text-stone-500 mt-1">Total encaissé</p>
        </Card>
        <Card className="p-4">
          <Wallet size={18} color="#4A5859" />
          <p className="text-2xl font-serif mt-2 text-stone-800">{totalAttendu.toLocaleString("fr-FR")} FCFA</p>
          <p className="text-xs text-stone-500 mt-1">Total attendu (année)</p>
        </Card>
        <Card className="p-4">
          <Receipt size={18} color="#C89B3C" />
          <p className="text-2xl font-serif mt-2 text-stone-800">{tauxRecouvrement}%</p>
          <p className="text-xs text-stone-500 mt-1">Taux de recouvrement</p>
        </Card>
      </div>

      <div className="mb-4 relative max-w-xs">
        <Search size={15} className="absolute left-3 top-2.5 text-stone-400" />
        <input className={`${inputCls} pl-8`} placeholder="Rechercher un apprenant…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <Card className="overflow-hidden">
        {situations.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Apprenant</th>
                <th className="text-left px-4 py-3">Filière</th>
                <th className="text-left px-4 py-3">Dû</th>
                <th className="text-left px-4 py-3">Payé</th>
                <th className="text-left px-4 py-3">Reste</th>
                <th className="text-left px-4 py-3">Statut</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {situations.map(s => (
                <tr key={s.apprenant.id} className="border-t border-stone-100 hover:bg-stone-50">
                  <td className="px-4 py-3 cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}>{s.apprenant.nom} {s.apprenant.prenom}</td>
                  <td className="px-4 py-3 text-stone-600 cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}>{config.filieres.find(f => f.id === s.apprenant.filiereId)?.nom || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}>{s.du.toLocaleString("fr-FR")}</td>
                  <td className="px-4 py-3 font-mono text-xs cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}>{s.paye.toLocaleString("fr-FR")}</td>
                  <td className="px-4 py-3 font-mono text-xs cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}>{s.reste.toLocaleString("fr-FR")}</td>
                  <td className="px-4 py-3 cursor-pointer" onClick={() => setSelectedApprenant(s.apprenant.id)}><Badge color={STATUT_PAIEMENT_COLORS[s.statut]}>{s.statut}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {s.reste > 0 && <button onClick={() => setCoupon(s)} className="text-stone-400 hover:text-[#1B4332]" title="Générer un coupon de rappel"><Bell size={14} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={Wallet} text="Aucun apprenant à afficher" />}
      </Card>

      {showForm && <PaiementForm apprenants={apprenants} onSave={save} onClose={() => setShowForm(false)} />}
      {selectedApprenant && (
        <HistoriquePaiementsModal
          apprenant={apprenants.find(a => a.id === selectedApprenant)}
          paiements={paiements.filter(p => p.apprenantId === selectedApprenant)}
          canEdit={canEdit}
          onRemove={remove}
          onClose={() => setSelectedApprenant(null)}
        />
      )}
      {showInsolvables && (
        <InsolvablesModal apprenants={apprenants} paiements={paiements} config={config} onClose={() => setShowInsolvables(false)} />
      )}
      {coupon && (
        <CouponRappelModal situation={coupon} config={config} onClose={() => setCoupon(null)} />
      )}
    </div>
  );
}

/* ---------- FICHIER DES INSOLVABLES ---------- */
function InsolvablesModal({ apprenants, paiements, config, onClose }) {
  const [mois, setMois] = useState(todayISO().slice(0, 7));

  const insolvables = useMemo(() => {
    return apprenants.filter(a => a.statut === "actif").filter(a => {
      const payeCeMois = paiements
        .filter(p => p.apprenantId === a.id && String(p.date).slice(0, 7) === mois)
        .reduce((s, p) => s + Number(p.montant), 0);
      return payeCeMois < (config.seuilInsolvabiliteMensuel ?? 50000);
    });
  }, [apprenants, paiements, mois, config.seuilInsolvabiliteMensuel]);

  return (
    <Modal title="Fichier des insolvables" onClose={onClose}>
      <div className="space-y-4">
        <div className="no-print flex items-end gap-3">
          <Field label="Mois concerné"><input type="month" className={inputCls} value={mois} onChange={(e) => setMois(e.target.value)} /></Field>
          <Btn onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</Btn>
        </div>
        <div className="printable-root">
          <p className="text-sm text-stone-500 mb-1">Liste des apprenants n'ayant pas versé le minimum mensuel requis ({(config.seuilInsolvabiliteMensuel ?? 50000).toLocaleString("fr-FR")} FCFA) — aucun détail financier n'est mentionné.</p>
          <p className="font-serif text-lg text-stone-800 mb-3 capitalize">Mois concerné : {mois}</p>
          {insolvables.length ? (
            <table className="w-full text-sm border border-stone-300">
              <thead className="bg-stone-50"><tr><th className="text-left px-2 py-1.5 border-b border-stone-300">Matricule</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Nom & prénom</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Filière</th></tr></thead>
              <tbody>
                {insolvables.map(a => (
                  <tr key={a.id}><td className="px-2 py-1.5 border-b border-stone-100 font-mono text-xs">{a.matricule}</td><td className="px-2 py-1.5 border-b border-stone-100">{a.nom} {a.prenom}</td><td className="px-2 py-1.5 border-b border-stone-100">{config.filieres.find(f => f.id === a.filiereId)?.nom || "—"}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-sm text-stone-400">Aucun apprenant insolvable pour ce mois.</p>}
        </div>
      </div>
    </Modal>
  );
}

/* ---------- COUPON DE RAPPEL DE SCOLARITÉ ---------- */
function CouponRappelModal({ situation, config, onClose }) {
  const { apprenant, reste } = situation;
  const filiere = config.filieres.find(f => f.id === apprenant.filiereId);
  const message = `Bonjour, ${config.etablissementNom} vous rappelle que le reste à payer pour la scolarité de ${apprenant.nom} ${apprenant.prenom} (${filiere?.nom || ""}) s'élève à ${reste.toLocaleString("fr-FR")} FCFA. Merci de régulariser votre situation. Cordialement.`;
  const telephone = (apprenant.telephone || "").replace(/[^0-9+]/g, "");
  const lienWhatsApp = `https://wa.me/${telephone.replace(/^0/, "237")}?text=${encodeURIComponent(message)}`;

  return (
    <Modal title="Coupon de rappel de scolarité" onClose={onClose}>
      <div className="space-y-4">
        <div className="printable-root border border-stone-300 rounded-lg p-6">
          <p className="text-center font-serif text-lg text-stone-800 mb-1">{config.etablissementNom}</p>
          <p className="text-center text-xs text-stone-500 mb-4">Coupon de rappel de scolarité</p>
          <div className="text-sm space-y-1">
            <p><span className="text-stone-500">Apprenant :</span> <span className="font-medium">{apprenant.nom} {apprenant.prenom}</span></p>
            <p><span className="text-stone-500">Matricule :</span> <span className="font-mono">{apprenant.matricule}</span></p>
            <p><span className="text-stone-500">Filière :</span> {filiere?.nom || "—"}</p>
            <p className="mt-3 font-serif text-lg text-[#B3402E]">Reste à payer : {reste.toLocaleString("fr-FR")} FCFA</p>
          </div>
          <p className="text-xs text-stone-400 mt-4">Merci de bien vouloir régulariser votre situation dans les meilleurs délais auprès du service de scolarité.</p>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          <Btn onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</Btn>
          {telephone ? (
            <a href={lienWhatsApp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg font-medium px-4 py-2 text-sm border border-stone-300 text-stone-700 hover:bg-stone-50">
              <MessageCircle size={15} /> Envoyer via WhatsApp
            </a>
          ) : <p className="text-xs text-stone-400 self-center">Aucun numéro de téléphone renseigné pour cet apprenant.</p>}
        </div>
      </div>
    </Modal>
  );
}

function PaiementForm({ apprenants, onSave, onClose }) {
  const [f, setF] = useState({ apprenantId: "", montant: "", typeFrais: "tranche1", mode: MODES_PAIEMENT[0], date: todayISO(), reference: "" });
  return (
    <Modal title="Enregistrer un paiement" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ ...f, montant: Number(f.montant) }); }} className="space-y-3">
        <Field label="Apprenant">
          <select className={inputCls} value={f.apprenantId} onChange={(e) => setF({ ...f, apprenantId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom} ({a.matricule})</option>)}
          </select>
        </Field>
        <div className="form-grid-2">
          <Field label="Montant (FCFA)"><input type="number" min="0" className={inputCls} value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value })} required /></Field>
          <Field label="Type de frais">
            <select className={inputCls} value={f.typeFrais} onChange={(e) => setF({ ...f, typeFrais: e.target.value })}>
              {TYPES_FRAIS.map(t => <option key={t.key} value={t.key}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Mode de paiement">
            <select className={inputCls} value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
              {MODES_PAIEMENT.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        </div>
        <Field label="Référence complémentaire (optionnel)" help="Le numéro de reçu officiel est généré automatiquement à l'enregistrement. Ce champ sert pour une référence externe si besoin (n° de carnet papier, etc.)"><input className={inputCls} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave({ ...f, montant: Number(f.montant) }); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

function HistoriquePaiementsModal({ apprenant, paiements, canEdit, onRemove, onClose }) {
  const sorted = [...paiements].sort((a, b) => b.date.localeCompare(a.date));
  const total = paiements.reduce((s, p) => s + Number(p.montant), 0);
  return (
    <Modal title={`Historique — ${apprenant?.nom} ${apprenant?.prenom}`} onClose={onClose}>
      <p className="text-sm text-stone-500 mb-3">Total versé : <span className="font-medium text-stone-800">{total.toLocaleString("fr-FR")} FCFA</span></p>
      {sorted.length ? (
        <ul className="divide-y divide-stone-100">
          {sorted.map(p => (
            <li key={p.id} className="py-2.5 flex items-center justify-between text-sm">
              <div>
                <p className="text-stone-700">{TYPES_FRAIS.find(t => t.key === p.typeFrais)?.label || p.typeFrais} <span className="font-mono text-xs text-stone-400">— {p.numeroRecu || "—"}</span></p>
                <p className="text-xs text-stone-400">{p.date} · {p.mode}{p.reference ? ` · Réf. ${p.reference}` : ""}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm">{Number(p.montant).toLocaleString("fr-FR")} FCFA</span>
                {canEdit && <button onClick={() => onRemove(p.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty icon={Receipt} text="Aucun paiement enregistré" />}
    </Modal>
  );
}

/* ============================================================
   COMPORTEMENT
   ============================================================ */
const INCIDENT_COLORS = { felicitation: "#2F6F4E", avertissement: "#C89B3C", sanction: "#B3402E", absence: "#4A5859" };

function ComportementView({ store, role }) {
  const { incidents, setIncidents, apprenants } = store;
  const [showForm, setShowForm] = useState(false);

  function save(i) {
    setIncidents([...incidents, { ...i, id: uid() }]);
    const a = apprenants.find(x => x.id === i.apprenantId);
    enregistrerActivite(store, role, "Comportement — " + i.type, `${a?.nom || ""} ${a?.prenom || ""}`);
    setShowForm(false);
  }
  function remove(id) { setIncidents(incidents.filter(i => i.id !== id)); }

  return (
    <div>
      <PageHeader title="Suivi du comportement" subtitle="Registre disciplinaire des apprenants"
        action={<Btn onClick={() => setShowForm(true)}><Plus size={15} /> Signaler</Btn>} />
      <Card className="overflow-hidden">
        {incidents.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr><th className="text-left px-4 py-3">Apprenant</th><th className="text-left px-4 py-3">Type</th><th className="text-left px-4 py-3">Description</th><th className="text-left px-4 py-3">Date</th><th></th></tr>
            </thead>
            <tbody>
              {[...incidents].reverse().map(i => (
                <tr key={i.id} className="border-t border-stone-100 hover:bg-stone-50">
                  <td className="px-4 py-3">{apprenants.find(a => a.id === i.apprenantId)?.nom || "—"} {apprenants.find(a => a.id === i.apprenantId)?.prenom || ""}</td>
                  <td className="px-4 py-3"><Badge color={INCIDENT_COLORS[i.type]}>{i.type}</Badge></td>
                  <td className="px-4 py-3 text-stone-600">{i.description}</td>
                  <td className="px-4 py-3 text-stone-400 text-xs">{i.date}</td>
                  <td className="px-4 py-3 text-right"><button onClick={() => remove(i.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={AlertTriangle} text="Aucun incident enregistré" />}
      </Card>
      {showForm && <IncidentForm apprenants={apprenants} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  );
}

function IncidentForm({ apprenants, onSave, onClose }) {
  const [f, setF] = useState({ apprenantId: "", type: "avertissement", description: "", date: todayISO() });
  return (
    <Modal title="Signaler un événement disciplinaire" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <Field label="Apprenant">
          <select className={inputCls} value={f.apprenantId} onChange={(e) => setF({ ...f, apprenantId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom}</option>)}
          </select>
        </Field>
        <Field label="Type">
          <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="felicitation">Félicitation</option>
            <option value="avertissement">Avertissement</option>
            <option value="sanction">Sanction</option>
            <option value="absence">Absence non justifiée</option>
          </select>
        </Field>
        <Field label="Description"><textarea className={inputCls} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} required /></Field>
        <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   AGENDA
   ============================================================ */
const EVT_COLORS = { rentree: "#2F6F4E", vacances: "#4A5859", examen: "#B3402E", conseil: "#C89B3C", autre: "#7a7a7a" };

function AgendaView({ store, role }) {
  const { evenements, setEvenements, config } = store;
  const canEdit = ["scolarite", "chef", "promoteur"].includes(role);
  const [showForm, setShowForm] = useState(false);
  const [rappelEvt, setRappelEvt] = useState(null);
  const sorted = [...evenements].sort((a, b) => a.dateDebut.localeCompare(b.dateDebut));

  function save(e) { setEvenements([...evenements, { ...e, id: uid() }]); setShowForm(false); }
  function remove(id) { setEvenements(evenements.filter(e => e.id !== id)); }

  return (
    <div>
      <PageHeader title="Agenda académique" subtitle="Grandes dates de l'année"
        action={canEdit && <Btn onClick={() => setShowForm(true)}><Plus size={15} /> Ajouter un événement</Btn>} />
      <div className="space-y-2">
        {sorted.length ? sorted.map(e => (
          <Card key={e.id} className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-1.5 h-10 rounded-full" style={{ backgroundColor: EVT_COLORS[e.type] }} />
              <div>
                <p className="font-medium text-stone-800 text-sm">{e.titre}</p>
                <p className="text-xs text-stone-400 mt-0.5">{e.dateDebut}{e.dateFin && e.dateFin !== e.dateDebut ? ` → ${e.dateFin}` : ""} {e.description && `· ${e.description}`}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge color={EVT_COLORS[e.type]}>{e.type}</Badge>
              <button onClick={() => setRappelEvt(e)} className="text-stone-400 hover:text-[#2F6F4E]" title="Préparer un rappel WhatsApp"><MessageCircle size={14} /></button>
              {canEdit && <button onClick={() => remove(e.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>}
            </div>
          </Card>
        )) : <Empty icon={Calendar} text="Aucun événement planifié" />}
      </div>
      {showForm && <EvenementForm onSave={save} onClose={() => setShowForm(false)} />}
      {rappelEvt && <RappelEvenementModal evenement={rappelEvt} config={config} onClose={() => setRappelEvt(null)} />}
    </div>
  );
}

function RappelEvenementModal({ evenement, config, onClose }) {
  const [copie, setCopie] = useState(false);
  const message = `${config.etablissementNom} vous rappelle : "${evenement.titre}" prévu le ${evenement.dateDebut}${evenement.dateFin && evenement.dateFin !== evenement.dateDebut ? ` (jusqu'au ${evenement.dateFin})` : ""}.${evenement.description ? ` ${evenement.description}` : ""} Merci de vous organiser en conséquence.`;

  function copier() {
    navigator.clipboard?.writeText(message);
    setCopie(true);
    setTimeout(() => setCopie(false), 2500);
  }

  return (
    <Modal title="Préparer un rappel WhatsApp" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-stone-400">L'envoi groupé automatique n'est pas possible sans service tiers payant. Copie ce message et colle-le dans ton groupe WhatsApp ou ta liste de diffusion.</p>
        <div className="bg-stone-50 border border-stone-200 rounded-lg p-4 text-sm text-stone-700">{message}</div>
        <div className="flex justify-end gap-2">
          <Btn variant="ghost" onClick={onClose}>Fermer</Btn>
          <Btn onClick={copier}>{copie ? <Check size={15} /> : <MessageCircle size={15} />} {copie ? "Copié !" : "Copier le message"}</Btn>
        </div>
      </div>
    </Modal>
  );
}

function EvenementForm({ onSave, onClose }) {
  const [f, setF] = useState({ titre: "", type: "autre", dateDebut: todayISO(), dateFin: "", description: "" });
  return (
    <Modal title="Ajouter un événement" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <Field label="Titre"><input className={inputCls} value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} required /></Field>
        <Field label="Type">
          <select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="rentree">Rentrée</option><option value="vacances">Vacances</option>
            <option value="examen">Examen</option><option value="conseil">Conseil de classe</option><option value="autre">Autre</option>
          </select>
        </Field>
        <div className="form-grid-2">
          <Field label="Date de début"><input type="date" className={inputCls} value={f.dateDebut} onChange={(e) => setF({ ...f, dateDebut: e.target.value })} required /></Field>
          <Field label="Date de fin (optionnel)"><input type="date" className={inputCls} value={f.dateFin} onChange={(e) => setF({ ...f, dateFin: e.target.value })} /></Field>
        </div>
        <Field label="Précisions"><textarea className={inputCls} rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   SUIVI DES COURS (PROGRESSION) — utile pour le suivi à distance
   ============================================================ */
function ProgressionView({ store, role }) {
  const { seances, setSeances, config, formateurs } = store;
  const [showForm, setShowForm] = useState(false);
  const [filtreFiliere, setFiltreFiliere] = useState("");

  function save(nouvelles) { setSeances([...seances, ...nouvelles]); setShowForm(false); }
  function remove(id) { setSeances(seances.filter(s => s.id !== id)); }

  const filtered = [...seances]
    .filter(s => !filtreFiliere || s.filiereId === filtreFiliere)
    .sort((a, b) => b.date.localeCompare(a.date));

  const tauxPresenceFormateurs = useMemo(() => {
    if (!seances.length) return null;
    const presents = seances.filter(s => s.present).length;
    return Math.round((presents / seances.length) * 100);
  }, [seances]);

  return (
    <div>
      <PageHeader title="Suivi des cours" subtitle="Cahier de texte numérique — utile pour le suivi même à distance"
        action={<Btn onClick={() => setShowForm(true)}><Plus size={15} /> Déclarer une séance</Btn>} />

      {tauxPresenceFormateurs !== null && (
        <Card className="p-4 mb-5 flex items-center gap-3">
          <Clock size={18} className="text-[#1B4332]" />
          <p className="text-sm text-stone-600">Taux de présence des formateurs aux séances déclarées : <span className="font-medium text-stone-800">{tauxPresenceFormateurs}%</span> ({seances.length} séance(s) enregistrée(s))</p>
        </Card>
      )}

      <div className="mb-4 max-w-xs">
        <select className={inputCls} value={filtreFiliere} onChange={(e) => setFiltreFiliere(e.target.value)}>
          <option value="">Toutes les filières</option>
          {config.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
        </select>
      </div>

      <div className="space-y-2">
        {filtered.length ? filtered.map(s => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 ${s.present ? "bg-[#2F6F4E]" : "bg-[#B3402E]"}`} />
                <div>
                  <p className="text-sm font-medium text-stone-800">
                    {config.filieres.find(f => f.id === s.filiereId)?.nom || "—"}
                    {s.matiereId && <span className="text-stone-500 font-normal"> · {config.matieres.find(m => m.id === s.matiereId)?.nom || ""}</span>}
                    <span className="text-stone-400 font-normal"> · {formateurs.find(fo => fo.id === s.formateurId)?.nom || "—"} {formateurs.find(fo => fo.id === s.formateurId)?.prenom || ""}</span>
                  </p>
                  <p className="text-xs text-stone-400 mt-0.5">{s.date} {s.dureeHeures ? `· ${s.dureeHeures}h` : ""} · {s.present ? "Formateur présent" : "Formateur absent"}</p>
                  {s.contenu && <p className="text-sm text-stone-600 mt-2">{s.contenu}</p>}
                </div>
              </div>
              <button onClick={() => remove(s.id)} className="text-stone-400 hover:text-[#B3402E] shrink-0"><Trash2 size={14} /></button>
            </div>
          </Card>
        )) : <Empty icon={ClipboardList} text="Aucune séance déclarée pour l'instant" />}
      </div>

      {showForm && <SeanceForm config={config} formateurs={formateurs} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  );
}

function SeanceForm({ config, formateurs, onSave, onClose }) {
  const premiereFiliere = config.filieres[0]?.id || "";
  const [f, setF] = useState({ filiereIds: premiereFiliere ? [premiereFiliere] : [], matiereId: "", formateurId: "", date: todayISO(), present: true, dureeHeures: "", contenu: "" });

  function choisirMatiere(matiereId) {
    const matiere = config.matieres.find(m => m.id === matiereId);
    let filiereIds = f.filiereIds;
    if (matiere) {
      filiereIds = matiere.troncCommun ? config.filieres.map(fi => fi.id) : (matiere.filiereId ? [matiere.filiereId] : f.filiereIds);
    }
    const formateurAuto = formateurs.find(fo => (fo.matiereIds || []).includes(matiereId));
    setF({ ...f, matiereId, filiereIds, formateurId: formateurAuto ? formateurAuto.id : f.formateurId });
  }
  function toggleFiliere(id) {
    setF({ ...f, filiereIds: f.filiereIds.includes(id) ? f.filiereIds.filter(x => x !== id) : [...f.filiereIds, id] });
  }
  function enregistrer() {
    if (!f.filiereIds.length) return;
    const dureeHeures = f.dureeHeures ? Number(f.dureeHeures) : null;
    const nouvelles = f.filiereIds.map(filiereId => ({ ...f, filiereId, dureeHeures, id: uid() }));
    onSave(nouvelles);
  }

  return (
    <Modal title="Déclarer une séance" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Matière" help="Sélectionner une matière présélectionne automatiquement le formateur qui l'enseigne, et — si c'est une matière de tronc commun — toutes les filières concernées.">
          <select className={inputCls} value={f.matiereId} onChange={(e) => choisirMatiere(e.target.value)}>
            <option value="">— Aucune matière précise —</option>
            {config.matieres.map(m => <option key={m.id} value={m.id}>{m.nom} {m.troncCommun ? "· tronc commun" : ""}</option>)}
          </select>
        </Field>
        <Field label="Filière(s) concernée(s)">
          <div className="flex flex-wrap gap-2">
            {config.filieres.map(fi => (
              <button type="button" key={fi.id} onClick={() => toggleFiliere(fi.id)}
                className={`px-2.5 py-1 rounded-full text-xs border ${f.filiereIds.includes(fi.id) ? "bg-[#1B4332] text-white border-[#1B4332]" : "border-stone-300 text-stone-600"}`}>
                {fi.nom}
              </button>
            ))}
          </div>
        </Field>
        <div className="form-grid-2">
          <Field label="Formateur">
            <select className={inputCls} value={f.formateurId} onChange={(e) => setF({ ...f, formateurId: e.target.value })} required>
              <option value="">— Choisir —</option>
              {formateurs.map(x => <option key={x.id} value={x.id}>{x.nom} {x.prenom}</option>)}
            </select>
          </Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Durée (heures)"><input type="number" min="0" step="0.5" className={inputCls} value={f.dureeHeures} onChange={(e) => setF({ ...f, dureeHeures: e.target.value })} /></Field>
        </div>
        <Field label="Le formateur est-il venu ?">
          <div className="flex gap-2">
            <button type="button" onClick={() => setF({ ...f, present: true })} className={`flex-1 px-3 py-2 rounded-lg text-sm border ${f.present ? "bg-[#1B4332] text-white border-[#1B4332]" : "border-stone-300 text-stone-600"}`}>Oui, présent</button>
            <button type="button" onClick={() => setF({ ...f, present: false })} className={`flex-1 px-3 py-2 rounded-lg text-sm border ${!f.present ? "bg-[#B3402E] text-white border-[#B3402E]" : "border-stone-300 text-stone-600"}`}>Absent</button>
          </div>
        </Field>
        <Field label="Contenu de la séance / matière traitée"><textarea className={inputCls} rows={3} value={f.contenu} onChange={(e) => setF({ ...f, contenu: e.target.value })} placeholder="Ex : Chapitre 3 — installation électrique domestique, TP pratique…" /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={enregistrer}><Check size={15} /> Enregistrer{f.filiereIds.length > 1 ? ` (${f.filiereIds.length} filières)` : ""}</Btn>
        </div>
      </div>
    </Modal>
  );
}

/* ============================================================
   TALENTS & SUGGESTIONS
   ============================================================ */
function TalentsView({ store, role }) {
  const { mentions, setMentions, suggestions, setSuggestions, apprenants } = store;
  const [showMentionForm, setShowMentionForm] = useState(false);
  const [showSuggestionForm, setShowSuggestionForm] = useState(false);

  function saveMention(m) { setMentions([...mentions, { ...m, id: uid(), auteurRole: role, date: todayISO() }]); setShowMentionForm(false); }
  function removeMention(id) { setMentions(mentions.filter(m => m.id !== id)); }
  function saveSuggestion(s) { setSuggestions([...suggestions, { ...s, id: uid(), auteurRole: role, date: todayISO(), statut: "nouveau" }]); setShowSuggestionForm(false); }
  function toggleLu(id) { setSuggestions(suggestions.map(s => s.id === id ? { ...s, statut: s.statut === "nouveau" ? "lu" : "nouveau" } : s)); }
  function removeSuggestion(id) { setSuggestions(suggestions.filter(s => s.id !== id)); }

  return (
    <div className="space-y-8">
      <PageHeader title="Talents & Suggestions" subtitle="Repérer les bons apprenants et faire remonter des idées" />

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-serif text-lg text-stone-700 flex items-center gap-2"><Star size={16} className="text-[#C89B3C]" /> Apprenants qui se démarquent</h3>
          <Btn small onClick={() => setShowMentionForm(true)}><Plus size={14} /> Signaler un talent</Btn>
        </div>
        <div className="space-y-2">
          {[...mentions].reverse().length ? [...mentions].reverse().map(m => (
            <Card key={m.id} className="p-4 flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-stone-800">{apprenants.find(a => a.id === m.apprenantId)?.nom || "—"} {apprenants.find(a => a.id === m.apprenantId)?.prenom || ""}</p>
                <p className="text-sm text-stone-600 mt-1">{m.note}</p>
                <p className="text-xs text-stone-400 mt-1">Repéré par {ROLES[m.auteurRole]?.label || m.auteurRole} · {m.date}</p>
              </div>
              <button onClick={() => removeMention(m.id)} className="text-stone-400 hover:text-[#B3402E] shrink-0"><Trash2 size={14} /></button>
            </Card>
          )) : <Empty icon={Star} text="Aucun apprenant signalé pour l'instant" />}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-serif text-lg text-stone-700 flex items-center gap-2"><Lightbulb size={16} className="text-[#C89B3C]" /> Boîte à suggestions</h3>
          <Btn small onClick={() => setShowSuggestionForm(true)}><Plus size={14} /> Laisser une suggestion</Btn>
        </div>
        <div className="space-y-2">
          {[...suggestions].reverse().length ? [...suggestions].reverse().map(s => (
            <Card key={s.id} className="p-4 flex items-start justify-between">
              <div>
                <p className="text-sm text-stone-700">{s.texte}</p>
                <p className="text-xs text-stone-400 mt-1">De {ROLES[s.auteurRole]?.label || s.auteurRole} · {s.date}</p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Badge color={s.statut === "nouveau" ? "#C89B3C" : "#4A5859"}>{s.statut}</Badge>
                {(role === "chef" || role === "promoteur") && (
                  <button onClick={() => toggleLu(s.id)} className="text-stone-400 hover:text-[#1B4332]"><Check size={14} /></button>
                )}
                <button onClick={() => removeSuggestion(s.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>
              </div>
            </Card>
          )) : <Empty icon={Lightbulb} text="Aucune suggestion pour l'instant" />}
        </div>
      </div>

      {showMentionForm && <MentionForm apprenants={apprenants} onSave={saveMention} onClose={() => setShowMentionForm(false)} />}
      {showSuggestionForm && <SuggestionForm onSave={saveSuggestion} onClose={() => setShowSuggestionForm(false)} />}
    </div>
  );
}

function MentionForm({ apprenants, onSave, onClose }) {
  const [f, setF] = useState({ apprenantId: "", note: "" });
  return (
    <Modal title="Signaler un apprenant qui se démarque" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <Field label="Apprenant">
          <select className={inputCls} value={f.apprenantId} onChange={(e) => setF({ ...f, apprenantId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom}</option>)}
          </select>
        </Field>
        <Field label="Observation / note"><textarea className={inputCls} rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Ex : Très bon niveau pratique, esprit d'initiative, pourrait viser un concours…" required /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

function SuggestionForm({ onSave, onClose }) {
  const [texte, setTexte] = useState("");
  return (
    <Modal title="Laisser une suggestion" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave({ texte }); }} className="space-y-3">
        <Field label="Votre suggestion ou proposition"><textarea className={inputCls} rows={4} value={texte} onChange={(e) => setTexte(e.target.value)} required /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave({ texte }); }}><Check size={15} /> Envoyer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   RELEVÉS & ATTESTATIONS
   ============================================================ */
const LIBELLES_DOC = {
  mensuel: "Relevé de notes — Fin de mois",
  trimestriel: "Relevé de notes — Fin de trimestre",
  semestriel: "Relevé de notes — Fin de semestre",
  fin_formation: "Relevé de notes — Fin de formation",
  attestation: "Attestation de fin de formation",
};

function calculerResultat(apprenant, notes, config, dateDebut, dateFin) {
  const { tronc, specifiques } = matieresPourFiliere(config, apprenant.filiereId);
  let mine = notes.filter(n => n.apprenantId === apprenant.id);
  if (dateDebut) mine = mine.filter(n => n.date >= dateDebut);
  if (dateFin) mine = mine.filter(n => n.date <= dateFin);
  const withNom = (n) => ({ ...n, matiereNom: config.matieres.find(m => m.id === n.matiereId)?.nom || "Matière inconnue", coef: config.matieres.find(m => m.id === n.matiereId)?.coefficient || 1, code: config.matieres.find(m => m.id === n.matiereId)?.code || "" });
  const rowsTronc = mine.filter(n => tronc.some(m => m.id === n.matiereId)).map(withNom);
  const rowsSpe = mine.filter(n => specifiques.some(m => m.id === n.matiereId)).map(withNom);
  const idsClasses = new Set([...tronc, ...specifiques].map(m => m.id));
  const rowsAutres = mine.filter(n => !idsClasses.has(n.matiereId)).map(withNom);
  const moyenne = moyennePonderee(mine, config.matieres);
  return { apprenant, rowsTronc, rowsSpe, rowsAutres, moyenne };
}

function RelevesView({ store, role }) {
  const { apprenants, notes, config } = store;
  const [docType, setDocType] = useState("mensuel");
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState(todayISO());
  const [scope, setScope] = useState("apprenant");
  const [apprenantId, setApprenantId] = useState("");
  const [filiereId, setFiliereId] = useState(config.filieres[0]?.id || "");
  const [classeId, setClasseId] = useState("");
  const [generated, setGenerated] = useState(null);

  const besoinDates = docType === "mensuel" || docType === "trimestriel" || docType === "semestriel";
  const classesFiliere = config.classes.filter(c => c.filiereId === filiereId);

  function apprenantsDuScope() {
    if (scope === "apprenant") return apprenants.filter(a => a.id === apprenantId);
    if (scope === "groupe") return apprenants.filter(a => a.filiereId === filiereId && (!classeId || a.classeId === classeId));
    if (scope === "filiere") return apprenants.filter(a => a.filiereId === filiereId);
    return [];
  }

  function generer() {
    const liste = apprenantsDuScope();
    const dd = besoinDates ? dateDebut : "";
    const df = besoinDates ? dateFin : "";
    let resultats = liste
      .map(a => calculerResultat(a, notes, config, dd, df))
      .sort((a, b) => (b.moyenne ?? -1) - (a.moyenne ?? -1))
      .map((r, i, arr) => ({ ...r, rang: arr.length > 1 ? i + 1 : null }));
    if (docType === "attestation") {
      const depart = config.prochainNumeroAttestation ?? 1;
      resultats = resultats.map((r, i) => ({ ...r, numeroDocument: `${String(depart + i).padStart(3, "0")}/${anneeCourte(config.anneeAcademique)}` }));
      store.setConfig({ ...config, prochainNumeroAttestation: depart + resultats.length });
    }
    setGenerated({ resultats, dateDebut: dd, dateFin: df });
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader title="Relevés & Attestations" subtitle="Génère les relevés de notes et attestations de fin de formation" />
        <Card className="p-5 mb-6 space-y-4">
          <div className="stats-grid-4">
            <Field label="Type de document">
              <select className={inputCls} value={docType} onChange={(e) => setDocType(e.target.value)}>
                <option value="mensuel">Fin de mois</option>
                <option value="trimestriel">Fin de trimestre</option>
                <option value="semestriel">Fin de semestre</option>
                <option value="fin_formation">Fin de formation (relevé)</option>
                <option value="attestation">Attestation de fin de formation</option>
              </select>
            </Field>
            {besoinDates && (
              <>
                <Field label="Depuis le"><input type="date" className={inputCls} value={dateDebut} onChange={(e) => setDateDebut(e.target.value)} /></Field>
                <Field label="Jusqu'au"><input type="date" className={inputCls} value={dateFin} onChange={(e) => setDateFin(e.target.value)} /></Field>
              </>
            )}
            <Field label="Portée">
              <select className={inputCls} value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="apprenant">Un apprenant</option>
                <option value="groupe">Un groupe / une classe</option>
                <option value="filiere">Toute une spécialité</option>
              </select>
            </Field>
          </div>
          <div className="form-grid-3">
            {scope === "apprenant" && (
              <Field label="Apprenant">
                <select className={inputCls} value={apprenantId} onChange={(e) => setApprenantId(e.target.value)}>
                  <option value="">— Choisir —</option>
                  {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom} ({a.matricule})</option>)}
                </select>
              </Field>
            )}
            {(scope === "groupe" || scope === "filiere") && (
              <Field label="Filière">
                <select className={inputCls} value={filiereId} onChange={(e) => { setFiliereId(e.target.value); setClasseId(""); }}>
                  {config.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
                </select>
              </Field>
            )}
            {scope === "groupe" && (
              <Field label="Classe / Session">
                <select className={inputCls} value={classeId} onChange={(e) => setClasseId(e.target.value)}>
                  <option value="">Toutes les classes de la filière</option>
                  {classesFiliere.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
                </select>
              </Field>
            )}
          </div>
          <Btn onClick={generer}><FileText size={15} /> Générer</Btn>
        </Card>
      </div>

      {generated && (
        generated.resultats.length ? (
          <div>
            <div className="no-print flex items-center justify-between mb-4">
              <p className="text-sm text-stone-500">{generated.resultats.length} document(s) généré(s)</p>
              <Btn onClick={() => window.print()}><Printer size={15} /> Imprimer / Enregistrer en PDF</Btn>
            </div>

            {generated.resultats.length > 1 && (
              <Card className="p-5 mb-6 no-print">
                <h3 className="font-serif text-base mb-3">Classement récapitulatif</h3>
                <table className="w-full text-sm">
                  <thead className="text-stone-500 text-xs uppercase"><tr><th className="text-left py-2">Rang</th><th className="text-left py-2">Apprenant</th><th className="text-left py-2">Moyenne</th><th className="text-left py-2">Mention</th></tr></thead>
                  <tbody>
                    {generated.resultats.map(r => (
                      <tr key={r.apprenant.id} className="border-t border-stone-100">
                        <td className="py-2">{r.rang}</td><td className="py-2">{r.apprenant.nom} {r.apprenant.prenom}</td>
                        <td className="py-2 font-mono">{r.moyenne !== null ? r.moyenne.toFixed(2) : "—"}/20</td><td className="py-2">{mention(r.moyenne)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
            )}

            {generated.resultats.map(r => (
              <div key={r.apprenant.id} className="print-page mb-6">
                {docType === "attestation" ? (
                  <AttestationDocument resultat={r} config={config} />
                ) : docType === "fin_formation" ? (
                  <RelevesOfficielDocument resultat={r} config={config} />
                ) : (
                  <BulletinDocument resultat={r} config={config} docType={docType} dateDebut={generated.dateDebut} dateFin={generated.dateFin} />
                )}
              </div>
            ))}
          </div>
        ) : <Card className="p-8 no-print"><Empty icon={FileText} text="Aucun apprenant ne correspond à cette sélection" /></Card>
      )}
    </div>
  );
}

function DocHeader({ config, sousTitre }) {
  return (
    <div className="text-center border-b-2 border-stone-800 pb-4 mb-6">
      <img src={LOGO_CESAME} alt="Logo" className="h-14 mx-auto mb-2" />
      <p className="text-xs uppercase tracking-wide text-stone-500">République du Cameroun — Ministère de l'Emploi et de la Formation Professionnelle (MINEFOP)</p>
      <h1 className="font-serif text-xl text-stone-800 mt-2">{config.etablissementNom}</h1>
      <p className="text-sm text-stone-500 mt-1">Année académique {config.anneeAcademique}</p>
      <h2 className="font-serif text-lg mt-3 text-stone-800">{sousTitre}</h2>
    </div>
  );
}

/* En-tête bilingue officiel (format MINEFOP) utilisé pour les documents à valeur légale :
   relevé de fin de formation et attestation. */
function EnTeteOfficiel({ config }) {
  return (
    <div className="mb-4">
      <div className="grid grid-cols-2 text-center text-[11px] leading-tight">
        <div>
          <p className="font-bold">REPUBLIQUE DU CAMEROUN</p>
          <p className="italic">Paix – Travail – Patrie</p>
          <p className="mt-1">MINISTERE DE L'EMPLOI ET DE LA<br />FORMATION PROFESSIONNELLE</p>
        </div>
        <div>
          <p className="font-bold">REPUBLIC OF CAMEROON</p>
          <p className="italic">Peace – Work – Fatherland</p>
          <p className="mt-1">MINISTRY OF EMPLOYMENT AND<br />VOCATIONAL TRAINING</p>
        </div>
      </div>
      <div className="text-center mt-3">
        <img src={LOGO_CESAME} alt="Logo" className="h-12 mx-auto mb-1" />
        <p className="font-serif text-base text-stone-800">{config.etablissementNom}</p>
        <p className="text-[10px] text-stone-500">Agrément N° {config.agrementMinefop}</p>
      </div>
    </div>
  );
}

function BulletinDocument({ resultat, config, docType, dateDebut, dateFin }) {
  const { apprenant, rowsTronc, rowsSpe, rowsAutres, moyenne, rang } = resultat;
  const filiere = config.filieres.find(f => f.id === apprenant.filiereId);
  const tableMatiere = (rows, titre) => rows.length > 0 && (
    <div className="mb-4">
      <p className="text-xs font-semibold uppercase text-stone-500 mb-1">{titre}</p>
      <table className="w-full text-sm border border-stone-300">
        <thead className="bg-stone-50"><tr><th className="text-left px-2 py-1.5 border-b border-stone-300">Matière</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Coef.</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Note/20</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td className="px-2 py-1.5 border-b border-stone-100">{r.matiereNom}</td><td className="px-2 py-1.5 border-b border-stone-100">{r.coef}</td><td className="px-2 py-1.5 border-b border-stone-100 font-mono">{r.valeur}</td></tr>)}</tbody>
      </table>
    </div>
  );
  return (
    <Card className="p-8 printable-root">
      <DocHeader config={config} sousTitre={LIBELLES_DOC[docType]} />
      <div className="grid grid-cols-2 gap-2 text-sm mb-6">
        <p><span className="text-stone-500">Nom & prénom :</span> <span className="font-medium">{apprenant.nom} {apprenant.prenom}</span></p>
        <p><span className="text-stone-500">Matricule :</span> <span className="font-mono">{apprenant.matricule}</span></p>
        <p><span className="text-stone-500">Filière :</span> {filiere?.nom || "—"}</p>
        <p><span className="text-stone-500">Date de naissance :</span> {apprenant.dateNaissance || "—"}{apprenant.lieuNaissance ? ` à ${apprenant.lieuNaissance}` : ""}</p>
        {dateDebut && dateFin && <p className="col-span-2"><span className="text-stone-500">Période :</span> du {dateDebut} au {dateFin}</p>}
      </div>
      {tableMatiere(rowsTronc, "Tronc commun")}
      {tableMatiere(rowsSpe, "Spécialité")}
      {tableMatiere(rowsAutres, "Autres matières")}
      {!rowsTronc.length && !rowsSpe.length && !rowsAutres.length && <p className="text-sm text-stone-400 mb-4">Aucune note enregistrée sur la période.</p>}
      <div className="flex items-center justify-between border-t border-stone-300 pt-4 mt-4">
        <p className="font-serif text-lg">Moyenne générale : <span className="font-semibold">{moyenne !== null ? moyenne.toFixed(2) : "—"}/20</span></p>
        <Badge color="#1B4332">{mention(moyenne)}</Badge>
      </div>
      {resultat.rang && <p className="text-sm text-stone-500 mt-2">Rang : {resultat.rang}</p>}
      <div className="grid grid-cols-2 gap-8 mt-16 text-sm">
        <div className="text-center"><p className="border-t border-stone-400 pt-2">Le Formateur principal</p></div>
        <div className="text-center"><p className="border-t border-stone-400 pt-2">Le Chef d'établissement</p></div>
      </div>
    </Card>
  );
}

/* Relevé officiel bilingue (format MINEFOP) — utilisé pour le relevé de fin de formation,
   en une seule table avec code matière, coefficient, note et total (coef × note). */
function RelevesOfficielDocument({ resultat, config }) {
  const { apprenant, rowsTronc, rowsSpe, rowsAutres, moyenne } = resultat;
  const filiere = config.filieres.find(f => f.id === apprenant.filiereId);
  const toutes = [...rowsTronc, ...rowsSpe, ...rowsAutres];
  const totalCoef = toutes.reduce((s, r) => s + Number(r.coef), 0);
  const totalPoints = toutes.reduce((s, r) => s + Number(r.coef) * Number(r.valeur), 0);

  return (
    <Card className="p-8 printable-root">
      <EnTeteOfficiel config={config} />
      <h1 className="text-center font-bold text-base mt-3 mb-1 uppercase">Attestation de réussite / Relevé de notes</h1>
      <p className="text-center text-xs italic mb-4">Success testimonial / Transcript</p>
      <p className="text-sm">Le Directeur du {config.etablissementNom} soussigné, atteste que :</p>
      <p className="text-xs italic mb-3">The Director of {config.etablissementNom} certifies that :</p>

      <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm mb-3">
        <p><span className="text-stone-500">M/Mme/Mlle :</span> <span className="font-semibold">{apprenant.nom} {apprenant.prenom}</span></p>
        <p className="text-xs italic text-stone-400">M/Mrs/Miss</p>
        <p><span className="text-stone-500">Né(e) le / Born on :</span> {apprenant.dateNaissance || "—"} <span className="text-stone-500">à / at :</span> {apprenant.lieuNaissance || "—"}</p>
        <p><span className="text-stone-500">N° Matricule / Matricule No :</span> <span className="font-mono">{apprenant.matricule}</span></p>
        <p><span className="text-stone-500">Spécialité :</span> {filiere?.nom || "—"}</p>
        <p><span className="text-stone-500">Session de :</span> {config.anneeAcademique}</p>
      </div>

      <p className="text-sm mb-1">A subi avec succès les épreuves de l'examen de <span className="font-semibold">EXAMEN DE FIN DE FORMATION</span></p>
      <p className="text-xs italic mb-3">Has qualified for the award of</p>

      <table className="w-full text-sm border border-stone-300 mb-2">
        <thead className="bg-stone-50">
          <tr>
            <th className="text-left px-2 py-1.5 border-b border-stone-300">Matières</th>
            <th className="text-left px-2 py-1.5 border-b border-stone-300">Code</th>
            <th className="text-left px-2 py-1.5 border-b border-stone-300">Coef.</th>
            <th className="text-left px-2 py-1.5 border-b border-stone-300">Note/20</th>
            <th className="text-left px-2 py-1.5 border-b border-stone-300">Total</th>
          </tr>
        </thead>
        <tbody>
          {toutes.map(r => (
            <tr key={r.id}>
              <td className="px-2 py-1 border-b border-stone-100">{r.matiereNom}</td>
              <td className="px-2 py-1 border-b border-stone-100 font-mono text-xs">{r.code || "—"}</td>
              <td className="px-2 py-1 border-b border-stone-100">{r.coef}</td>
              <td className="px-2 py-1 border-b border-stone-100 font-mono">{Number(r.valeur).toFixed(2)}</td>
              <td className="px-2 py-1 border-b border-stone-100 font-mono">{(Number(r.coef) * Number(r.valeur)).toFixed(2)}</td>
            </tr>
          ))}
          <tr className="font-semibold bg-stone-50">
            <td className="px-2 py-1.5" colSpan={2}>Total</td>
            <td className="px-2 py-1.5">{totalCoef}</td>
            <td></td>
            <td className="px-2 py-1.5 font-mono">{totalPoints.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      <div className="flex items-center justify-between mt-3 mb-4">
        <p className="text-sm">MOYENNE GENERALE : <span className="font-serif text-lg font-semibold">{moyenne !== null ? moyenne.toFixed(2) : "—"}/20.00</span></p>
        <p className="text-sm">Et a obtenu la mention : <span className="font-semibold">{mention(moyenne)}</span></p>
      </div>

      <p className="text-xs text-stone-600 mb-1">En foi de quoi le présent document est établi et délivré pour servir et valoir ce que de droit.</p>
      <p className="text-xs italic text-stone-400 mb-6">In witness whereof the present document is given with all the privileges thereto pertaining./-</p>

      <p className="text-sm mb-10">{(config.siegeAdresse || "Bertoua").split("–")[0].trim()}, le {todayISO()}</p>
      <div className="text-right text-sm">
        <p className="font-semibold">Le Directeur</p>
        <p className="mt-12 italic">{config.directeurNom}</p>
      </div>
    </Card>
  );
}

function AttestationDocument({ resultat, config }) {
  const { apprenant, moyenne, numeroDocument } = resultat;
  const filiere = config.filieres.find(f => f.id === apprenant.filiereId);
  const reussi = moyenne !== null && moyenne >= (config.seuilReussite ?? 10);
  const lieu = (config.siegeAdresse || "Bertoua").split("–")[0].trim();
  return (
    <Card className="p-10 printable-root">
      <EnTeteOfficiel config={config} />
      <div className="text-center text-sm font-bold mb-4">
        <p>LE DIRECTEUR</p>
        <p className="text-xs italic font-normal">THE DIRECTOR</p>
      </div>

      <div className="text-xs space-y-1.5 mb-4 text-stone-700">
        <p>Vu la loi N°76/12 du 08 Juillet 1976 portant organisation de la formation professionnelle au Cameroun ;</p>
        <p className="italic text-stone-400">Mindful of law n°76/12 of 8 July 1976 on the organisation of vocational training in Cameroon ;</p>
        <p>Vu le décret N°79/201 du 28 Mai 1979 et les arrêtés subséquents ;</p>
        <p className="italic text-stone-400">Mindful of decree n°79/201 of 28 May 1979 and subsequent orders of implementation ;</p>
        <p>Vu le décret N°2012/644 du 28 décembre 2012 portant organisation du Ministère de l'Emploi et de la Formation Professionnelle ;</p>
        <p className="italic text-stone-400">Mindful of the decree N°2012/644 of 28 December 2012 organizing the Ministry of Employment and Vocational Training ;</p>
        <p>Vu l'arrêté N° {config.agrementMinefop} portant octroi d'agrément à {config.etablissementNom} ;</p>
        <p className="italic text-stone-400">Mindful of the order N° {config.agrementMinefop} on the issuance of authorization to {config.etablissementNom} ;</p>
        <p>Vu les notes aux différentes évaluations, année académique {config.anneeAcademique} ;</p>
        <p className="italic text-stone-400">Mindful of the scores for the various evaluations, academic year {config.anneeAcademique} ;</p>
      </div>

      <div className="text-center text-sm font-bold my-4">
        <p>DECERNE A</p>
        <p className="text-xs italic font-normal">AWARDS TO</p>
      </div>

      <p className="text-sm text-center mb-1">
        M/Mme/Mlle <span className="font-semibold">{apprenant.nom} {apprenant.prenom}</span>, Né(e) le <span className="font-semibold">{apprenant.dateNaissance || "—"}</span> à <span className="font-semibold">{apprenant.lieuNaissance || "—"}</span>
      </p>

      <div className="text-center mt-4 mb-2">
        <p className="text-base font-bold uppercase">{reussi ? `L'attestation de fin de formation en ${filiere?.nom || ""}` : `L'attestation de suivi de formation en ${filiere?.nom || ""}`}</p>
        <p className="text-xs italic">{reussi ? "The end of training certificate" : "The training completion certificate"}</p>
      </div>
      <p className="text-center text-sm mb-6">Mention <span className="font-semibold">{mention(moyenne)}</span></p>

      <p className="text-xs text-stone-600 mb-1">En foi de quoi la présente attestation est établie pour servir et valoir ce que de droit.</p>
      <p className="text-xs italic text-stone-400 mb-8">The present certificate is issued to serve where need be.</p>

      <p className="text-sm mb-10">Fait à {lieu}, le {todayISO()}</p>

      <div className="grid grid-cols-2 gap-8 text-center text-sm">
        <div><p className="font-semibold">L'impétrant</p><p className="text-xs italic font-normal">The holder</p><p className="mt-14">{apprenant.nom} {apprenant.prenom}</p></div>
        <div><p className="font-semibold">Le Directeur</p><p className="text-xs italic font-normal">The Director</p><p className="mt-14 italic">{config.directeurNom}</p></div>
      </div>

      {numeroDocument && <p className="text-xs text-stone-400 mt-8">N° {numeroDocument}</p>}
    </Card>
  );
}

/* ============================================================
   CONTRATS FORMATEURS
   ============================================================ */
function ContratsView({ store, role }) {
  const { contrats, setContrats, formateurs, config } = store;
  const [showForm, setShowForm] = useState(false);
  const [impression, setImpression] = useState(null);

  function save(c) {
    setContrats([...contrats, { ...c, id: uid() }]);
    const f = formateurs.find(x => x.id === c.formateurId);
    enregistrerActivite(store, role, "Contrat formateur généré", `${f?.nom || ""} ${f?.prenom || ""} — du ${c.dateDebut} au ${c.dateFin}`);
    setShowForm(false);
  }
  function remove(id) { setContrats(contrats.filter(c => c.id !== id)); }

  return (
    <div>
      <PageHeader title="Contrats formateurs" subtitle="Protocoles d'accord de prestation des formations"
        action={<Btn onClick={() => setShowForm(true)}><Plus size={15} /> Nouveau contrat</Btn>} />
      <Card className="overflow-hidden">
        {contrats.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr><th className="text-left px-4 py-3">Formateur</th><th className="text-left px-4 py-3">Période</th><th className="text-left px-4 py-3">Quota horaire</th><th className="text-left px-4 py-3">Rémunération</th><th></th></tr>
            </thead>
            <tbody>
              {[...contrats].reverse().map(c => {
                const f = formateurs.find(x => x.id === c.formateurId);
                return (
                  <tr key={c.id} className="border-t border-stone-100 hover:bg-stone-50">
                    <td className="px-4 py-3">{f?.nom} {f?.prenom}</td>
                    <td className="px-4 py-3 text-stone-500 text-xs">du {c.dateDebut} au {c.dateFin}</td>
                    <td className="px-4 py-3 text-stone-600">{c.quotaHoraireMensuel}h / mois</td>
                    <td className="px-4 py-3 font-mono text-xs">{Number(c.remunerationMensuelle).toLocaleString("fr-FR")} FCFA</td>
                    <td className="px-4 py-3 text-right flex items-center justify-end gap-2">
                      <button onClick={() => setImpression(c)} className="text-stone-400 hover:text-[#1B4332]" title="Voir / imprimer"><Printer size={14} /></button>
                      <button onClick={() => remove(c.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty icon={FileText} text="Aucun contrat généré pour l'instant" />}
      </Card>
      {showForm && <ContratForm formateurs={formateurs} config={config} onSave={save} onClose={() => setShowForm(false)} />}
      {impression && (
        <Modal title="Contrat formateur" onClose={() => setImpression(null)}>
          <div className="no-print flex justify-end mb-3"><Btn onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</Btn></div>
          <ContratDocument contrat={impression} formateur={formateurs.find(f => f.id === impression.formateurId)} config={config} />
        </Modal>
      )}
    </div>
  );
}

function ContratForm({ formateurs, config, onSave, onClose }) {
  const [f, setF] = useState({
    formateurId: "", cni: "", dateDebut: todayISO(), dateFin: "", quotaHoraireMensuel: 40,
    modules: "", remunerationMensuelle: "", lieuSignature: (config.siegeAdresse || "").split("–")[0].trim() || "Bertoua",
    dateSignature: todayISO(),
  });
  return (
    <Modal title="Générer un contrat formateur" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Formateur">
          <select className={inputCls} value={f.formateurId} onChange={(e) => setF({ ...f, formateurId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {formateurs.map(x => <option key={x.id} value={x.id}>{x.nom} {x.prenom}</option>)}
          </select>
        </Field>
        <Field label="N° CNI du formateur (optionnel)"><input className={inputCls} value={f.cni} onChange={(e) => setF({ ...f, cni: e.target.value })} /></Field>
        <div className="form-grid-2">
          <Field label="Période — début"><input type="date" className={inputCls} value={f.dateDebut} onChange={(e) => setF({ ...f, dateDebut: e.target.value })} /></Field>
          <Field label="Période — fin"><input type="date" className={inputCls} value={f.dateFin} onChange={(e) => setF({ ...f, dateFin: e.target.value })} /></Field>
          <Field label="Quota horaire mensuel (heures)"><input type="number" min="0" className={inputCls} value={f.quotaHoraireMensuel} onChange={(e) => setF({ ...f, quotaHoraireMensuel: e.target.value })} /></Field>
          <Field label="Rémunération mensuelle (FCFA)"><input type="number" min="0" className={inputCls} value={f.remunerationMensuelle} onChange={(e) => setF({ ...f, remunerationMensuelle: e.target.value })} required /></Field>
        </div>
        <Field label="Unités d'enseignement / modules concernés" help="Un module par ligne — reproduit tel quel dans l'Article 1 du contrat.">
          <textarea className={inputCls} rows={3} value={f.modules} onChange={(e) => setF({ ...f, modules: e.target.value })} placeholder={"Ex :\nDécoration\nRéalisation des mets"} />
        </Field>
        <div className="form-grid-2">
          <Field label="Lieu de signature"><input className={inputCls} value={f.lieuSignature} onChange={(e) => setF({ ...f, lieuSignature: e.target.value })} /></Field>
          <Field label="Date de signature"><input type="date" className={inputCls} value={f.dateSignature} onChange={(e) => setF({ ...f, dateSignature: e.target.value })} /></Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => onSave({ ...f, quotaHoraireMensuel: Number(f.quotaHoraireMensuel), remunerationMensuelle: Number(f.remunerationMensuelle) })}><Check size={15} /> Générer le contrat</Btn>
        </div>
      </div>
    </Modal>
  );
}

function ContratDocument({ contrat, formateur, config }) {
  const modulesListe = (contrat.modules || "").split("\n").map(m => m.trim()).filter(Boolean);
  const remLettres = Number(contrat.remunerationMensuelle).toLocaleString("fr-FR");
  return (
    <div className="printable-root text-sm leading-relaxed text-stone-800">
      <div className="border-b-2 border-stone-800 pb-3 mb-4 flex items-start justify-between gap-4">
        <img src={LOGO_CESAME} alt="Logo" className="h-14" />
        <div className="text-center flex-1 text-xs">
          <p className="font-semibold">REPUBLIQUE DU CAMEROUN</p>
          <p className="italic">Paix – Travail – Patrie</p>
          <p className="mt-1">MINISTERE DE L'EMPLOI ET DE LA FORMATION PROFESSIONNELLE</p>
        </div>
      </div>
      <p className="text-xs">Agrément N° {config.agrementMinefop} · Siège : {config.siegeAdresse} · Tél. : {config.telephonesEtablissement}</p>
      <p className="text-xs mb-4">Représenté par le Directeur, Monsieur <span className="font-semibold italic">{config.directeurNom}</span></p>

      <div className="border border-stone-800 p-3 mb-4 text-sm ml-auto max-w-sm">
        <p><span className="font-semibold">Monsieur :</span> {formateur?.nom} {formateur?.prenom}</p>
        <p><span className="font-semibold italic">CNI N° :</span> {contrat.cni || ""}</p>
        <p>Demeurant à {config.siegeAdresse?.split("–")[0]?.trim() || ""}, Tél. : {formateur?.telephone || ""}</p>
        <p className="italic mt-1">Formateur consultant</p>
      </div>

      <h1 className="text-center font-bold text-lg mb-4 uppercase">Protocole d'accord de prestation des formations</h1>

      <p className="font-bold underline mb-2">ETANT PREALABLEMENT RAPPELE CE QUI SUIT :</p>
      <ul className="list-disc pl-5 space-y-2 mb-3">
        <li>Monsieur <span className="font-semibold">{formateur?.nom} {formateur?.prenom}</span> est consultant formateur à {config.etablissementNom}, et en cette qualité, est soumis au respect de la charte de respect mutuel en vigueur, et à la stricte conformité au règlement intérieur des personnels dont il a pris acte et connaissance.</li>
        <li>Le présent protocole d'accord a pour objet de compléter et de préciser les conditions de rémunération du consultant formateur, en complément de tout accord verbal ou écrit préalable, exprimant les exigences de prestation des services d'enseignement et de formation des apprenants inscrits.</li>
      </ul>
      <p className="mb-3">EN CONSEQUENCE, IL EST CONVENU CE QUI SUIT :</p>

      <p className="font-bold underline mb-1">ARTICLE 1 – OBJET DE L'ACCORD</p>
      <p className="mb-1">Le présent accord a pour objet de préciser certaines obligations conditionnant la rémunération du consultant formateur dans l'exécution de ses services de formation pour la période allant du <span className="font-semibold">{contrat.dateDebut}</span> au <span className="font-semibold">{contrat.dateFin}</span>, pour un quota horaire mensuel de <span className="font-semibold">{contrat.quotaHoraireMensuel} heures environ</span>.</p>
      {modulesListe.length > 0 && (
        <>
          <p>Les unités d'enseignement concernées sont :</p>
          <ul className="list-disc pl-5">
            {modulesListe.map((m, i) => <li key={i} className="font-semibold">{m}</li>)}
          </ul>
        </>
      )}
      <p className="italic mt-1 mb-3">Ces spécifications pourront connaître des modifications de commun accord !</p>

      <p className="font-bold underline mb-1">ARTICLE 2 – ENCADREMENT ET DILIGENCE</p>
      <p className="mb-3">Avant de débuter un module de formation, le consultant formateur a obligation de présenter le plan de formation avec les objectifs pédagogiques conformes aux compétences professionnelles et savoir-faire arrêtés par l'administration ; proposer au moins une épreuve avec corrigé pour l'évaluation mensuelle ; à mi-parcours de formation et presqu'en fin de formation, le formateur consultant proposera à chaque fois 2 épreuves d'EPS et de MSP avec corrigés. Le consultant formateur, à son arrivée, doit émarger dans le registre de présence, dispenser les formations dans les règles de l'art, contrôler l'effectivité des apprenants en procédant à l'appel et en signant la fiche de présence y afférente, remplir et signer le cahier de texte, et émarger dans le registre de présence à la sortie.</p>

      <p className="font-bold underline mb-1">ARTICLE 3 – UN EXPOSE TOUS LES MOIS</p>
      <p className="mb-3">Le consultant formateur a obligation tous les mois d'exercer les apprenants aux travaux d'investigation et d'imprégnation professionnelles sur le terrain ; les résultats devant constituer des exposés thématiques, présentés par groupes d'apprenants.</p>

      <p className="font-bold underline mb-1">ARTICLE 4 – UN CAS PRATIQUE PAR MOIS</p>
      <p className="mb-3">Le consultant formateur a obligation d'organiser et de tenir au moins un cas pratique par mois ; le cas pratique est axé sur la mise en situation réelle de l'apprenant en condition de travailleur, constitué sur la base d'une documentation professionnelle, des outils de pratique professionnelle, et calqué sur la pratique réelle du métier en entreprise.</p>

      <p className="font-bold underline mb-1">ARTICLE 5 – CORRECTION DES COPIES ET REPORT DES NOTES</p>
      <p className="mb-3">Le consultant formateur a obligation de composer les épreuves et mettre le corrigé à la disposition de l'administration ; attribuer les sujets des exposés de l'examen et les coordonner, corriger toutes les copies qui lui sont dues et reporter les notes dans un délai de sept jours ordinaires après le passage de l'épreuve en évaluation ou en examen.</p>

      <p className="font-bold underline mb-1">ARTICLE 6 – FICHE RAPPORT MENSUEL</p>
      <p className="mb-3">Le consultant formateur a obligation de remplir une fiche de rapport mensuel par module dispensé et/ou classe enseignée, et la fiche mensuelle d'évaluation comportementale des apprenants, à remplir et retourner à l'administration dans les délais (au plus tard le dernier jour du mois en cours).</p>

      <p className="font-bold underline mb-1">ARTICLE 7 – REMUNERATION</p>
      <p className="mb-3">Le formateur consultant percevra une rémunération mensuelle de <span className="font-semibold">{remLettres} F CFA</span> sur la durée de son contrat, et ne sera rémunéré qu'après satisfaction des articles 2, 3, 4, 5 et 6 ci-dessus mentionnés, pris en compte totalement ou partiellement selon les spécificités mensuelles. Dès que le consultant formateur a totalement rempli ses engagements, sa rémunération sera disponible au plus tard sept (7) jours après la date de fin de ses engagements. L'administration se réserve le droit de retenir toute rémunération jusqu'à satisfaction des exigences par le consultant formateur concerné. Toutefois, passé un délai de 07 jours ordinaires sans satisfaction des articles ci-dessus, l'administration procède à l'affectation des tâches d'obligation à un autre consultant formateur dont le paiement est prélevé sur la rémunération du mis en cause, le restant lui étant restitué.</p>

      <p className="font-bold underline mb-1">ARTICLE 8 – COMPTE SALAIRE</p>
      <p className="mb-3">La rémunération du formateur consultant sera reversée en espèces au sein de {config.etablissementNom} avec l'accord de ce dernier. Le montant conclu pour la prestation sera reversé dans le délai.</p>

      <p className="font-bold underline mb-1">ARTICLE 9 – DISPOSITION FINALE</p>
      <p className="mb-6">Les parties conviennent totalement, sans restriction aucune, à ce protocole d'accord et s'engagent individuellement à son application. Le consultant formateur s'engage à respecter le présent protocole d'accord, et reconnaît n'avoir aucune voix de recours au cas où ce dernier ne respecterait pas ses obligations.</p>

      <p className="mb-8">Fait à {contrat.lieuSignature}, le {contrat.dateSignature}</p>
      <div className="grid grid-cols-2 gap-8 text-center">
        <div><p className="font-semibold">Le Directeur</p><p className="mt-16 italic">{config.directeurNom}</p></div>
        <div><p className="font-semibold">Le consultant formateur</p><p className="mt-16 italic">{formateur?.nom} {formateur?.prenom}</p></div>
      </div>
    </div>
  );
}

/* ============================================================
   CONFORMITÉ FORMATEURS (obligations contractuelles mensuelles)
   ============================================================ */
function ConformiteView({ store, role }) {
  const { conformite, setConformite, formateurs, seances } = store;
  const [mois, setMois] = useState(todayISO().slice(0, 7));
  const [lignes, setLignes] = useState({});

  useEffect(() => {
    const init = {};
    formateurs.forEach(f => {
      const existant = conformite.find(c => c.formateurId === f.id && c.mois === mois);
      init[f.id] = existant || { exposeRealise: false, casPratiqueRealise: false, notesRenduesDelai: false, rapportMensuelRendu: false };
    });
    setLignes(init);
    // eslint-disable-next-line
  }, [mois, formateurs.length]);

  function toggle(formateurId, champ) {
    setLignes({ ...lignes, [formateurId]: { ...lignes[formateurId], [champ]: !lignes[formateurId]?.[champ] } });
  }

  function seancesDuMois(formateurId) {
    return seances.filter(s => s.formateurId === formateurId && String(s.date).slice(0, 7) === mois);
  }

  function enregistrer() {
    const conserves = conformite.filter(c => c.mois !== mois);
    const nouveaux = formateurs.map(f => ({ id: uid(), formateurId: f.id, mois, ...lignes[f.id] }));
    setConformite([...conserves, ...nouveaux]);
    enregistrerActivite(store, role, "Conformité formateurs", `Grille de conformité enregistrée pour ${mois}`);
  }

  return (
    <div>
      <PageHeader title="Conformité formateurs" subtitle="Suivi des obligations contractuelles mensuelles (base de décision pour le paiement)" />
      <Card className="p-5 mb-6">
        <Field label="Mois concerné"><input type="month" className={inputCls} value={mois} onChange={(e) => setMois(e.target.value)} /></Field>
      </Card>
      <div className="space-y-3">
        {formateurs.length ? formateurs.map(f => {
          const l = lignes[f.id] || {};
          const nbSeances = seancesDuMois(f.id).length;
          const seancesPresent = seancesDuMois(f.id).filter(s => s.present).length;
          const conforme = l.exposeRealise && l.casPratiqueRealise && l.notesRenduesDelai && l.rapportMensuelRendu;
          return (
            <Card key={f.id} className="p-4">
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <p className="text-sm font-medium text-stone-800">{f.nom} {f.prenom} <span className="text-stone-400 font-normal text-xs">— {f.specialite}</span></p>
                <Badge color={conforme ? "#2F6F4E" : "#B3402E"}>{conforme ? "Conforme pour paiement" : "Incomplet"}</Badge>
              </div>
              <p className="text-xs text-stone-500 mb-3">Séances déclarées ce mois : <span className="font-medium">{nbSeances}</span> ({seancesPresent} présence(s) confirmée(s)) — calculé automatiquement depuis le Suivi des cours.</p>
              <div className="stats-grid-4">
                {[
                  ["exposeRealise", "Exposé mensuel réalisé"],
                  ["casPratiqueRealise", "Cas pratique tenu"],
                  ["notesRenduesDelai", "Notes rendues dans les délais"],
                  ["rapportMensuelRendu", "Fiche de rapport mensuel rendue"],
                ].map(([champ, label]) => (
                  <label key={champ} className="flex items-center gap-2 text-xs text-stone-600 cursor-pointer bg-stone-50 rounded-lg px-2.5 py-2 border border-stone-200">
                    <input type="checkbox" checked={!!l[champ]} onChange={() => toggle(f.id, champ)} className="w-4 h-4" />
                    {label}
                  </label>
                ))}
              </div>
            </Card>
          );
        }) : <Empty icon={CheckSquare} text="Aucun formateur enregistré" />}
      </div>
      {formateurs.length > 0 && (
        <div className="mt-4"><Btn onClick={enregistrer}><Check size={15} /> Enregistrer la grille du mois</Btn></div>
      )}
    </div>
  );
}

function DoublonsFilieresCard({ store, role }) {
  const { config } = store;
  const [choix, setChoix] = useState({}); // pairKey -> id à garder
  const [ignores, setIgnores] = useState([]); // pairKey ignorées

  const paires = useMemo(() => detecterDoublonsFilieres(config.filieres), [config.filieres]);
  const visibles = paires.filter(p => !ignores.includes(`${p.a.id}|${p.b.id}`));

  if (!visibles.length) return null;

  function fusionner(pair) {
    const cle = `${pair.a.id}|${pair.b.id}`;
    const garderId = choix[cle] || pair.a.id;
    const supprimerId = garderId === pair.a.id ? pair.b.id : pair.a.id;
    const nomGarde = garderId === pair.a.id ? pair.a.nom : pair.b.nom;
    const nomSupprime = supprimerId === pair.a.id ? pair.a.nom : pair.b.nom;
    fusionnerFilieres(store, garderId, supprimerId);
    enregistrerActivite(store, role, "Fusion de filières", `« ${nomSupprime} » fusionnée dans « ${nomGarde} »`);
  }

  return (
    <Card className="p-5 border-2 border-[#C89B3C]">
      <h3 className="font-serif text-base mb-1 flex items-center gap-2"><AlertTriangle size={16} className="text-[#C89B3C]" /> Doublons potentiels détectés</h3>
      <p className="text-xs text-stone-400 mb-4">Ces filières semblent désigner la même chose (orthographe différente). Choisis le nom à garder, puis fusionne — les apprenants, classes et matières associés seront automatiquement basculés vers la filière conservée.</p>
      <div className="space-y-3">
        {visibles.map((p, i) => {
          const cle = `${p.a.id}|${p.b.id}`;
          const garde = choix[cle] || p.a.id;
          return (
            <div key={cle} className="border border-stone-200 rounded-lg p-3 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={garde === p.a.id} onChange={() => setChoix({ ...choix, [cle]: p.a.id })} /> {p.a.nom}
                </label>
                <span className="text-stone-300">vs</span>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="radio" checked={garde === p.b.id} onChange={() => setChoix({ ...choix, [cle]: p.b.id })} /> {p.b.nom}
                </label>
                <Badge color="#C89B3C">{Math.round(p.score * 100)}% similaires</Badge>
              </div>
              <div className="flex gap-2">
                <Btn variant="ghost" small onClick={() => setIgnores([...ignores, cle])}>Ce n'est pas un doublon</Btn>
                <Btn small onClick={() => fusionner(p)}><Check size={13} /> Fusionner</Btn>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

/* ============================================================
   APPEL JOURNALIER DES APPRENANTS
   ============================================================ */
function AppelView({ store, role }) {
  const { apprenants, config, appels, setAppels } = store;
  const [date, setDate] = useState(todayISO());
  const [filiereId, setFiliereId] = useState(config.filieres[0]?.id || "");
  const [classeId, setClasseId] = useState("");
  const [etat, setEtat] = useState({});
  const [enregistre, setEnregistre] = useState(false);

  const classesFiliere = config.classes.filter(c => c.filiereId === filiereId);
  const liste = apprenants.filter(a => a.filiereId === filiereId && (!classeId || a.classeId === classeId) && a.statut === "actif");

  useEffect(() => {
    const init = {};
    liste.forEach(a => {
      const rec = appels.find(r => r.apprenantId === a.id && r.date === date);
      init[a.id] = rec ? rec.present : true;
    });
    setEtat(init);
    setEnregistre(liste.length > 0 && liste.every(a => appels.some(r => r.apprenantId === a.id && r.date === date)));
    // eslint-disable-next-line
  }, [date, filiereId, classeId, apprenants.length, appels.length]);

  function toggle(id) { setEtat({ ...etat, [id]: !etat[id] }); }
  function toutPresent() { const n = {}; liste.forEach(a => n[a.id] = true); setEtat(n); }

  function enregistrer() {
    const idsDuJour = new Set(liste.map(a => a.id));
    const conserves = appels.filter(r => !(r.date === date && idsDuJour.has(r.apprenantId)));
    const nouveaux = liste.map(a => ({ id: uid(), apprenantId: a.id, date, present: !!etat[a.id], filiereId }));
    setAppels([...conserves, ...nouveaux]);
    enregistrerActivite(store, role, "Appel journalier", `Appel du ${date} pour ${liste.length} apprenant(s) — ${config.filieres.find(f => f.id === filiereId)?.nom || ""}`);
    setEnregistre(true);
  }

  const alertesAbsences = useMemo(() => {
    const seuil = todayISO(new Date(Date.now() - 30 * 864e5));
    const compte = {};
    appels.filter(r => !r.present && r.date >= seuil).forEach(r => { compte[r.apprenantId] = (compte[r.apprenantId] || 0) + 1; });
    return Object.entries(compte).filter(([, n]) => n >= 3).map(([id, n]) => ({ apprenant: apprenants.find(a => a.id === id), n })).filter(x => x.apprenant).sort((a, b) => b.n - a.n);
  }, [appels, apprenants]);

  const presents = liste.filter(a => etat[a.id]).length;

  return (
    <div>
      <PageHeader title="Appel journalier" subtitle="Présence quotidienne des apprenants" />
      <Card className="p-5 mb-6">
        <div className="form-grid-3 mb-4">
          <Field label="Date"><input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Filière">
            <select className={inputCls} value={filiereId} onChange={(e) => { setFiliereId(e.target.value); setClasseId(""); }}>
              {config.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
            </select>
          </Field>
          <Field label="Classe / Session">
            <select className={inputCls} value={classeId} onChange={(e) => setClasseId(e.target.value)}>
              <option value="">Toutes les classes</option>
              {classesFiliere.map(c => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </Field>
        </div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-stone-500">{presents}/{liste.length} présent(s) {enregistre && <Badge color="#2F6F4E">Appel déjà enregistré ce jour</Badge>}</p>
          <Btn variant="ghost" small onClick={toutPresent}>Tout marquer présent</Btn>
        </div>
        {liste.length ? (
          <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
            {liste.map(a => (
              <label key={a.id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-stone-200 cursor-pointer hover:bg-stone-50">
                <span className="text-sm text-stone-700">{a.nom} {a.prenom} <span className="text-stone-400 font-mono text-xs">({a.matricule})</span></span>
                <input type="checkbox" checked={!!etat[a.id]} onChange={() => toggle(a.id)} className="w-5 h-5" />
              </label>
            ))}
          </div>
        ) : <Empty icon={CheckSquare} text="Aucun apprenant actif dans cette sélection" />}
        <div className="flex justify-end mt-4">
          <Btn onClick={enregistrer}><Check size={15} /> Enregistrer l'appel</Btn>
        </div>
      </Card>

      {alertesAbsences.length > 0 && (
        <Card className="p-5 border-2 border-[#B3402E]">
          <h3 className="font-serif text-base mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-[#B3402E]" /> Alertes absences (30 derniers jours)</h3>
          <ul className="space-y-2">
            {alertesAbsences.map(x => {
              const tel = (x.apprenant.telephone || "").replace(/[^0-9+]/g, "");
              const message = `Bonjour, ${config.etablissementNom} vous informe que ${x.apprenant.nom} ${x.apprenant.prenom} cumule ${x.n} absence(s) non justifiée(s) au cours des 30 derniers jours. Merci de vous rapprocher de la scolarité. Cordialement.`;
              const lien = tel ? `https://wa.me/${tel.replace(/^0/, "237")}?text=${encodeURIComponent(message)}` : null;
              return (
                <li key={x.apprenant.id} className="flex items-center justify-between text-sm">
                  <span className="text-stone-700">{x.apprenant.nom} {x.apprenant.prenom}</span>
                  <div className="flex items-center gap-2">
                    <Badge color="#B3402E">{x.n} absence(s)</Badge>
                    {lien ? (
                      <a href={lien} target="_blank" rel="noreferrer" className="text-stone-400 hover:text-[#2F6F4E]" title="Alerter via WhatsApp"><MessageCircle size={15} /></a>
                    ) : <span className="text-xs text-stone-300" title="Aucun téléphone renseigné"><MessageCircle size={15} /></span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ============================================================
   EMPLOI DU TEMPS DES FORMATEURS
   ============================================================ */
const JOURS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

function EmploiTempsView({ store, role }) {
  const { creneaux, setCreneaux, formateurs, config } = store;
  const canEdit = ["scolarite", "chef", "promoteur"].includes(role);
  const [showForm, setShowForm] = useState(false);
  const [filtreFormateur, setFiltreFormateur] = useState("");

  function save(c) { setCreneaux([...creneaux, { ...c, id: uid() }]); setShowForm(false); }
  function remove(id) { setCreneaux(creneaux.filter(c => c.id !== id)); }

  const filtres = creneaux.filter(c => !filtreFormateur || c.formateurId === filtreFormateur);

  return (
    <div>
      <PageHeader title="Emploi du temps des formateurs" subtitle="Créneaux hebdomadaires"
        action={canEdit && <Btn onClick={() => setShowForm(true)}><Plus size={15} /> Ajouter un créneau</Btn>} />
      <div className="mb-4 max-w-xs">
        <select className={inputCls} value={filtreFormateur} onChange={(e) => setFiltreFormateur(e.target.value)}>
          <option value="">Tous les formateurs</option>
          {formateurs.map(f => <option key={f.id} value={f.id}>{f.nom} {f.prenom}</option>)}
        </select>
      </div>
      <div className="space-y-5">
        {JOURS.map(jour => {
          const items = filtres.filter(c => c.jour === jour).sort((a, b) => a.heureDebut.localeCompare(b.heureDebut));
          if (!items.length) return null;
          return (
            <div key={jour}>
              <p className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">{jour}</p>
              <div className="space-y-2">
                {items.map(c => (
                  <Card key={c.id} className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge color="#1B4332">{c.heureDebut} – {c.heureFin}</Badge>
                      <span className="text-sm text-stone-700">{formateurs.find(f => f.id === c.formateurId)?.nom} {formateurs.find(f => f.id === c.formateurId)?.prenom}</span>
                      <span className="text-xs text-stone-400">{config.matieres.find(m => m.id === c.matiereId)?.nom || ""} · {config.filieres.find(f => f.id === c.filiereId)?.nom || ""}</span>
                    </div>
                    {canEdit && <button onClick={() => remove(c.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button>}
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
        {!filtres.length && <Empty icon={CalendarClock} text="Aucun créneau renseigné" />}
      </div>
      {showForm && <CreneauForm formateurs={formateurs} config={config} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  );
}

function CreneauForm({ formateurs, config, onSave, onClose }) {
  const [f, setF] = useState({ jour: "Lundi", heureDebut: "08:00", heureFin: "10:00", formateurId: "", matiereId: "", filiereId: config.filieres[0]?.id || "" });
  return (
    <Modal title="Ajouter un créneau" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <div className="form-grid-3">
          <Field label="Jour">
            <select className={inputCls} value={f.jour} onChange={(e) => setF({ ...f, jour: e.target.value })}>
              {JOURS.map(j => <option key={j} value={j}>{j}</option>)}
            </select>
          </Field>
          <Field label="Heure de début"><input type="time" className={inputCls} value={f.heureDebut} onChange={(e) => setF({ ...f, heureDebut: e.target.value })} /></Field>
          <Field label="Heure de fin"><input type="time" className={inputCls} value={f.heureFin} onChange={(e) => setF({ ...f, heureFin: e.target.value })} /></Field>
        </div>
        <Field label="Formateur">
          <select className={inputCls} value={f.formateurId} onChange={(e) => setF({ ...f, formateurId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {formateurs.map(x => <option key={x.id} value={x.id}>{x.nom} {x.prenom}</option>)}
          </select>
        </Field>
        <div className="form-grid-2">
          <Field label="Filière">
            <select className={inputCls} value={f.filiereId} onChange={(e) => setF({ ...f, filiereId: e.target.value })}>
              {config.filieres.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
            </select>
          </Field>
          <Field label="Matière">
            <select className={inputCls} value={f.matiereId} onChange={(e) => setF({ ...f, matiereId: e.target.value })}>
              <option value="">—</option>
              {config.matieres.map(x => <option key={x.id} value={x.id}>{x.nom}</option>)}
            </select>
          </Field>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   STAGES & INSERTION PROFESSIONNELLE
   ============================================================ */
const STATUTS_INSERTION = ["En recherche", "Stage en cours", "Inséré(e) en emploi", "Poursuite d'études", "Sans nouvelles"];
const COULEURS_INSERTION = { "En recherche": "#C89B3C", "Stage en cours": "#4A5859", "Inséré(e) en emploi": "#2F6F4E", "Poursuite d'études": "#1B4332", "Sans nouvelles": "#B3402E" };

function StagesView({ store, role }) {
  const { stages, setStages, apprenants, config } = store;
  const [showForm, setShowForm] = useState(false);
  const canEdit = ["scolarite", "chef"].includes(role);

  function save(s) { setStages([...stages, { ...s, id: uid() }]); setShowForm(false); }
  function remove(id) { setStages(stages.filter(s => s.id !== id)); }

  const stats = STATUTS_INSERTION.map(s => ({ statut: s, n: stages.filter(x => x.statutInsertion === s).length }));

  return (
    <div>
      <PageHeader title="Stages & Insertion professionnelle" subtitle="Suivi des anciens apprenants après la formation"
        action={canEdit && <Btn onClick={() => setShowForm(true)}><Plus size={15} /> Ajouter un suivi</Btn>} />
      <div className="stats-grid-5 mb-6">
        {stats.map(s => (
          <Card key={s.statut} className="p-3 text-center">
            <p className="text-xl font-serif" style={{ color: COULEURS_INSERTION[s.statut] }}>{s.n}</p>
            <p className="text-xs text-stone-500 mt-1">{s.statut}</p>
          </Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        {stages.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr><th className="text-left px-4 py-3">Apprenant</th><th className="text-left px-4 py-3">Filière</th><th className="text-left px-4 py-3">Entreprise / Poste</th><th className="text-left px-4 py-3">Période</th><th className="text-left px-4 py-3">Statut</th>{canEdit && <th></th>}</tr>
            </thead>
            <tbody>
              {[...stages].reverse().map(s => {
                const a = apprenants.find(x => x.id === s.apprenantId);
                return (
                  <tr key={s.id} className="border-t border-stone-100 hover:bg-stone-50">
                    <td className="px-4 py-3">{a?.nom} {a?.prenom}</td>
                    <td className="px-4 py-3 text-stone-600">{config.filieres.find(f => f.id === a?.filiereId)?.nom || "—"}</td>
                    <td className="px-4 py-3 text-stone-600">{s.entreprise} {s.poste ? `— ${s.poste}` : ""}</td>
                    <td className="px-4 py-3 text-stone-400 text-xs">{s.dateDebut} {s.dateFin ? `→ ${s.dateFin}` : ""}</td>
                    <td className="px-4 py-3"><Badge color={COULEURS_INSERTION[s.statutInsertion]}>{s.statutInsertion}</Badge></td>
                    {canEdit && <td className="px-4 py-3 text-right"><button onClick={() => remove(s.id)} className="text-stone-400 hover:text-[#B3402E]"><Trash2 size={14} /></button></td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <Empty icon={Briefcase} text="Aucun suivi de stage/insertion enregistré" />}
      </Card>
      {showForm && <StageForm apprenants={apprenants} onSave={save} onClose={() => setShowForm(false)} />}
    </div>
  );
}

function StageForm({ apprenants, onSave, onClose }) {
  const [f, setF] = useState({ apprenantId: "", entreprise: "", poste: "", dateDebut: todayISO(), dateFin: "", statutInsertion: "En recherche", note: "" });
  return (
    <Modal title="Ajouter un suivi de stage / insertion" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onSave(f); }} className="space-y-3">
        <Field label="Apprenant">
          <select className={inputCls} value={f.apprenantId} onChange={(e) => setF({ ...f, apprenantId: e.target.value })} required>
            <option value="">— Choisir —</option>
            {apprenants.map(a => <option key={a.id} value={a.id}>{a.nom} {a.prenom}</option>)}
          </select>
        </Field>
        <div className="form-grid-2">
          <Field label="Entreprise"><input className={inputCls} value={f.entreprise} onChange={(e) => setF({ ...f, entreprise: e.target.value })} /></Field>
          <Field label="Poste occupé"><input className={inputCls} value={f.poste} onChange={(e) => setF({ ...f, poste: e.target.value })} /></Field>
          <Field label="Date de début"><input type="date" className={inputCls} value={f.dateDebut} onChange={(e) => setF({ ...f, dateDebut: e.target.value })} /></Field>
          <Field label="Date de fin (optionnel)"><input type="date" className={inputCls} value={f.dateFin} onChange={(e) => setF({ ...f, dateFin: e.target.value })} /></Field>
        </div>
        <Field label="Statut">
          <select className={inputCls} value={f.statutInsertion} onChange={(e) => setF({ ...f, statutInsertion: e.target.value })}>
            {STATUTS_INSERTION.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Note"><textarea className={inputCls} rows={2} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
          <Btn type="button" onClick={() => { onSave(f); }}><Check size={15} /> Enregistrer</Btn>
        </div>
      </form>
    </Modal>
  );
}

/* ============================================================
   RECHERCHE GLOBALE
   ============================================================ */
function RechercheView({ store, role }) {
  const { apprenants, formateurs, paiements, config } = store;
  const [q, setQ] = useState("");
  const terme = q.trim().toLowerCase();

  const resApprenants = terme ? apprenants.filter(a => `${a.nom} ${a.prenom} ${a.matricule}`.toLowerCase().includes(terme)) : [];
  const resFormateurs = terme ? formateurs.filter(f => `${f.nom} ${f.prenom} ${f.specialite || ""}`.toLowerCase().includes(terme)) : [];

  return (
    <div>
      <PageHeader title="Recherche globale" subtitle="Retrouve un apprenant, un formateur ou un paiement en un instant" />
      <div className="relative max-w-md mb-6">
        <Search size={15} className="absolute left-3 top-2.5 text-stone-400" />
        <input className={`${inputCls} pl-8`} placeholder="Nom, prénom, matricule, spécialité…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      </div>
      {!terme ? (
        <Empty icon={Search} text="Commence à taper pour rechercher" />
      ) : (
        <div className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase text-stone-500 mb-2">Apprenants ({resApprenants.length})</p>
            {resApprenants.length ? (
              <div className="space-y-2">
                {resApprenants.slice(0, 20).map(a => (
                  <Card key={a.id} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-stone-800">{a.nom} {a.prenom}</p>
                      <p className="text-xs text-stone-400 font-mono">{a.matricule} · {config.filieres.find(f => f.id === a.filiereId)?.nom || "—"}</p>
                    </div>
                    <Badge color={STATUT_COLORS[a.statut] || "#4A5859"}>{a.statut}</Badge>
                  </Card>
                ))}
              </div>
            ) : <p className="text-sm text-stone-400">Aucun résultat</p>}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase text-stone-500 mb-2">Formateurs ({resFormateurs.length})</p>
            {resFormateurs.length ? (
              <div className="space-y-2">
                {resFormateurs.slice(0, 20).map(f => (
                  <Card key={f.id} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-stone-800">{f.nom} {f.prenom}</p>
                      <p className="text-xs text-stone-400">{f.specialite}</p>
                    </div>
                    <Badge color={STATUT_COLORS[f.statut]}>{f.statut}</Badge>
                  </Card>
                ))}
              </div>
            ) : <p className="text-sm text-stone-400">Aucun résultat</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   RAPPORTS STATISTIQUES MINEFOP
   ============================================================ */
function RapportsView({ store, role }) {
  const { apprenants, formateurs, config, notes } = store;

  const parFiliereSexe = config.filieres.map(f => {
    const liste = apprenants.filter(a => a.filiereId === f.id);
    return { nom: f.nom, M: liste.filter(a => a.sexe === "M").length, F: liste.filter(a => a.sexe === "F").length, total: liste.length };
  });
  const totalM = parFiliereSexe.reduce((s, f) => s + f.M, 0);
  const totalF = parFiliereSexe.reduce((s, f) => s + f.F, 0);

  const reussite = useMemo(() => {
    let evalues = 0, reussis = 0;
    apprenants.forEach(a => {
      const { toutes } = matieresPourFiliere(config, a.filiereId);
      const mine = notes.filter(n => n.apprenantId === a.id && toutes.some(m => m.id === n.matiereId));
      if (!mine.length) return;
      const moy = moyennePonderee(mine, config.matieres);
      if (moy === null) return;
      evalues++;
      if (moy >= (config.seuilReussite ?? 10)) reussis++;
    });
    return { evalues, reussis, taux: evalues ? Math.round((reussis / evalues) * 100) : 0 };
  }, [apprenants, notes, config]);

  const formateursParStatut = [
    { statut: "Permanent", n: formateurs.filter(f => f.statut === "permanent").length },
    { statut: "Vacataire", n: formateurs.filter(f => f.statut === "vacataire").length },
  ];

  return (
    <div>
      <div className="no-print flex items-center justify-between mb-6">
        <PageHeader title="Rapports statistiques MINEFOP" subtitle="Indicateurs prêts à transmettre à la tutelle" />
        <Btn onClick={() => window.print()}><Printer size={15} /> Imprimer / PDF</Btn>
      </div>

      <Card className="p-8 printable-root">
        <DocHeader config={config} sousTitre="Rapport statistique de l'établissement" />

        <h3 className="font-serif text-base mb-2">Effectifs par filière et par sexe</h3>
        <table className="w-full text-sm border border-stone-300 mb-6">
          <thead className="bg-stone-50"><tr><th className="text-left px-2 py-1.5 border-b border-stone-300">Filière</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Masculin</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Féminin</th><th className="text-left px-2 py-1.5 border-b border-stone-300">Total</th></tr></thead>
          <tbody>
            {parFiliereSexe.map(f => (
              <tr key={f.nom}><td className="px-2 py-1.5 border-b border-stone-100">{f.nom}</td><td className="px-2 py-1.5 border-b border-stone-100">{f.M}</td><td className="px-2 py-1.5 border-b border-stone-100">{f.F}</td><td className="px-2 py-1.5 border-b border-stone-100 font-medium">{f.total}</td></tr>
            ))}
            <tr className="font-medium"><td className="px-2 py-1.5">Total général</td><td className="px-2 py-1.5">{totalM}</td><td className="px-2 py-1.5">{totalF}</td><td className="px-2 py-1.5">{totalM + totalF}</td></tr>
          </tbody>
        </table>

        <h3 className="font-serif text-base mb-2">Formateurs par statut</h3>
        <table className="w-full text-sm border border-stone-300 mb-6">
          <tbody>
            {formateursParStatut.map(f => (
              <tr key={f.statut}><td className="px-2 py-1.5 border-b border-stone-100">{f.statut}</td><td className="px-2 py-1.5 border-b border-stone-100 font-medium">{f.n}</td></tr>
            ))}
          </tbody>
        </table>

        <h3 className="font-serif text-base mb-2">Taux de réussite global</h3>
        <p className="text-sm text-stone-700">Sur <span className="font-medium">{reussite.evalues}</span> apprenant(s) évalué(s), <span className="font-medium">{reussite.reussis}</span> ont atteint la moyenne de réussite (soit un taux de <span className="font-medium">{reussite.taux}%</span>).</p>

        <p className="text-xs text-stone-400 mt-8">Document généré automatiquement le {todayISO()} à partir des données de l'établissement.</p>
      </Card>
    </div>
  );
}

/* ============================================================
   JOURNAL D'ACTIVITÉ
   ============================================================ */
function JournalView({ store, role }) {
  const { journal } = store;
  return (
    <div>
      <PageHeader title="Journal d'activité" subtitle="Historique des actions importantes réalisées dans l'application" />
      <Card className="overflow-hidden">
        {journal.length ? (
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase">
              <tr><th className="text-left px-4 py-3">Date</th><th className="text-left px-4 py-3">Heure</th><th className="text-left px-4 py-3">Profil</th><th className="text-left px-4 py-3">Action</th><th className="text-left px-4 py-3">Détails</th></tr>
            </thead>
            <tbody>
              {journal.map(j => (
                <tr key={j.id} className="border-t border-stone-100">
                  <td className="px-4 py-3 text-stone-500 text-xs">{j.date}</td>
                  <td className="px-4 py-3 text-stone-400 text-xs">{j.heure}</td>
                  <td className="px-4 py-3"><Badge color="#1B4332">{ROLES[j.role]?.label || j.role}</Badge></td>
                  <td className="px-4 py-3 font-medium text-stone-700">{j.action}</td>
                  <td className="px-4 py-3 text-stone-500">{j.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty icon={History} text="Aucune activité enregistrée pour l'instant" />}
      </Card>
    </div>
  );
}

/* ============================================================
   PARAMÈTRES
   ============================================================ */
function ParametresView({ store, role }) {
  const { config, setConfig } = store;
  const [newFiliere, setNewFiliere] = useState({ nom: "", abreviation: "", type: "longue", dureeMois: 12 });
  const [newClasse, setNewClasse] = useState({ nom: "", filiereId: "" });
  const [newMatiere, setNewMatiere] = useState({ nom: "", code: "", coefficient: 1, troncCommun: true, filiereId: "" });
  const [nouveauxCodes, setNouveauxCodes] = useState({ formateur: "", scolarite: "", chef: "", promoteur: "" });
  const [showImportFilieres, setShowImportFilieres] = useState(false);
  const [showImportModules, setShowImportModules] = useState(false);

  function addFiliere() {
    if (!newFiliere.nom.trim()) return;
    setConfig({ ...config, filieres: [...config.filieres, { id: uid(), ...newFiliere, nom: newFiliere.nom.toUpperCase().trim(), dureeMois: newFiliere.type === "courte" ? Number(newFiliere.dureeMois) : 12 }] });
    setNewFiliere({ nom: "", abreviation: "", type: "longue", dureeMois: 12 });
  }
  function removeFiliere(id) { setConfig({ ...config, filieres: config.filieres.filter(f => f.id !== id) }); }
  function toutesMajuscules() { setConfig({ ...config, filieres: config.filieres.map(f => ({ ...f, nom: f.nom.toUpperCase() })) }); }
  function exporter() {
    exporterTout(store);
    enregistrerActivite(store, role, "Export des données", "Export Excel complet généré");
  }
  function addClasse() {
    if (!newClasse.nom.trim() || !newClasse.filiereId) return;
    setConfig({ ...config, classes: [...config.classes, { id: uid(), ...newClasse }] });
    setNewClasse({ nom: "", filiereId: "" });
  }
  function removeClasse(id) { setConfig({ ...config, classes: config.classes.filter(c => c.id !== id) }); }
  function addMatiere() {
    if (!newMatiere.nom.trim()) return;
    if (!newMatiere.troncCommun && !newMatiere.filiereId) return;
    setConfig({ ...config, matieres: [...config.matieres, { id: uid(), ...newMatiere, coefficient: Number(newMatiere.coefficient), filiereId: newMatiere.troncCommun ? null : newMatiere.filiereId }] });
    setNewMatiere({ nom: "", code: "", coefficient: 1, troncCommun: true, filiereId: "" });
  }
  function removeMatiere(id) { setConfig({ ...config, matieres: config.matieres.filter(m => m.id !== id) }); }
  function saveCodes() {
    const misAJour = { ...config.accessCodes };
    for (const r of Object.keys(ROLES)) {
      if (nouveauxCodes[r] && nouveauxCodes[r].trim()) misAJour[r] = hacherCode(nouveauxCodes[r].trim());
    }
    setConfig({ ...config, accessCodes: misAJour });
    enregistrerActivite(store, role, "Codes d'accès modifiés", "Mise à jour des codes de connexion");
    setNouveauxCodes({ formateur: "", scolarite: "", chef: "", promoteur: "" });
  }
  function saveGeneral(patch) { setConfig({ ...config, ...patch }); }

  return (
    <div className="space-y-6">
      <PageHeader title="Paramètres" subtitle="Configuration de l'établissement" />

      <Card className="p-5 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="font-serif text-base flex items-center gap-2"><Download size={16} /> Export complet des données</h3>
          <p className="text-xs text-stone-400 mt-1">Télécharge un fichier Excel avec toutes tes données (apprenants, notes, paiements, etc.) — pour ne jamais dépendre uniquement de l'application.</p>
        </div>
        <Btn onClick={exporter}><Download size={15} /> Exporter en Excel</Btn>
      </Card>


      <Card className="p-5">
        <h3 className="font-serif text-base mb-4">Informations générales</h3>
        <div className="form-grid-2">
          <Field label="Nom de l'établissement"><input className={inputCls} defaultValue={config.etablissementNom} onBlur={(e) => saveGeneral({ etablissementNom: e.target.value })} /></Field>
          <Field label="Année académique"><input className={inputCls} defaultValue={config.anneeAcademique} onBlur={(e) => saveGeneral({ anneeAcademique: e.target.value })} /></Field>
          <Field label="Code ville (matricule)"><input className={inputCls} defaultValue={config.villeCode} maxLength={2} onBlur={(e) => saveGeneral({ villeCode: e.target.value.toUpperCase() })} /></Field>
          <Field label="Code section (matricule)"><input className={inputCls} defaultValue={config.sectionCode} maxLength={3} onBlur={(e) => saveGeneral({ sectionCode: e.target.value.toUpperCase() })} /></Field>
        </div>
        <p className="text-xs text-stone-400 mt-2">Format du matricule généré : Ville + Section + Année + Abréviation filière + N° (ex : BSF26INFO001)</p>

        <h4 className="text-sm font-medium text-stone-600 mt-5 mb-3">Informations pour les contrats & documents officiels</h4>
        <div className="form-grid-2">
          <Field label="N° d'agrément MINEFOP"><input className={inputCls} defaultValue={config.agrementMinefop} onBlur={(e) => saveGeneral({ agrementMinefop: e.target.value })} /></Field>
          <Field label="Nom du Directeur"><input className={inputCls} defaultValue={config.directeurNom} onBlur={(e) => saveGeneral({ directeurNom: e.target.value })} /></Field>
          <Field label="Adresse du siège"><input className={inputCls} defaultValue={config.siegeAdresse} onBlur={(e) => saveGeneral({ siegeAdresse: e.target.value })} /></Field>
          <Field label="Téléphone(s) de l'établissement"><input className={inputCls} defaultValue={config.telephonesEtablissement} onBlur={(e) => saveGeneral({ telephonesEtablissement: e.target.value })} /></Field>
          <Field label="Email de l'établissement"><input className={inputCls} defaultValue={config.emailEtablissement} onBlur={(e) => saveGeneral({ emailEtablissement: e.target.value })} /></Field>
          <Field label="Localisation détaillée"><input className={inputCls} defaultValue={config.localisationDetail} onBlur={(e) => saveGeneral({ localisationDetail: e.target.value })} /></Field>
        </div>

        <div className="mt-3 max-w-xs">
          <Field label="Moyenne minimale de réussite (/20)" help="Seuil utilisé pour décider si une attestation de fin de formation est une attestation de réussite ou simplement de suivi.">
            <input type="number" min="0" max="20" step="0.5" className={inputCls} defaultValue={config.seuilReussite}
              onBlur={(e) => saveGeneral({ seuilReussite: Number(e.target.value) })} />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-base">Filières & offres de formation</h3>
          <div className="flex gap-2">
            <Btn variant="outline" small onClick={toutesMajuscules}>Tout en MAJUSCULES</Btn>
            <Btn variant="outline" small onClick={() => setShowImportFilieres(true)}><Upload size={13} /> Importer un fichier</Btn>
          </div>
        </div>
        <p className="text-xs text-stone-400 mb-3">Les nouvelles filières sont automatiquement enregistrées en MAJUSCULES. Une formation « longue » dure 1 an (pas de notion de session). Une formation « courte » dure de 1 à 6 mois — plusieurs sessions peuvent se succéder dans l'année.</p>
        <div className="stats-grid-5 mb-3 items-end">
          <Field label="Nom de la filière"><input className={inputCls} value={newFiliere.nom} onChange={(e) => setNewFiliere({ ...newFiliere, nom: e.target.value.toUpperCase() })} /></Field>
          <Field label="Abréviation"><input className={inputCls} placeholder="Ex : INFO" value={newFiliere.abreviation} onChange={(e) => setNewFiliere({ ...newFiliere, abreviation: e.target.value.toUpperCase() })} /></Field>
          <Field label="Type">
            <select className={inputCls} value={newFiliere.type} onChange={(e) => setNewFiliere({ ...newFiliere, type: e.target.value })}>
              <option value="longue">Longue (1 an)</option>
              <option value="courte">Courte (1-6 mois)</option>
            </select>
          </Field>
          {newFiliere.type === "courte" && (
            <Field label="Durée (mois)">
              <select className={inputCls} value={newFiliere.dureeMois} onChange={(e) => setNewFiliere({ ...newFiliere, dureeMois: e.target.value })}>
                {[1, 2, 3, 4, 5, 6].map(m => <option key={m} value={m}>{m} mois</option>)}
              </select>
            </Field>
          )}
          <Btn onClick={addFiliere}><Plus size={15} /> Ajouter</Btn>
        </div>
        <div className="flex flex-wrap gap-2">
          {config.filieres.map(f => (
            <span key={f.id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-stone-100 text-stone-700">
              {f.nom} <span className="text-stone-400">({f.abreviation || "—"} · {f.type === "courte" ? `${f.dureeMois} mois` : "1 an"})</span>
              <button onClick={() => removeFiliere(f.id)}><X size={12} /></button>
            </span>
          ))}
        </div>
      </Card>

      <DoublonsFilieresCard store={store} role={role} />

      <Card className="p-5">
        <h3 className="font-serif text-base mb-4">Classes</h3>
        <div className="flex gap-2 mb-3">
          <input className={inputCls} placeholder="Nom de classe (ex: Info 1A)" value={newClasse.nom} onChange={(e) => setNewClasse({ ...newClasse, nom: e.target.value })} />
          <select className={inputCls} value={newClasse.filiereId} onChange={(e) => setNewClasse({ ...newClasse, filiereId: e.target.value })}>
            <option value="">Filière…</option>
            {config.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select>
          <Btn onClick={addClasse}><Plus size={15} /></Btn>
        </div>
        <div className="flex flex-wrap gap-2">
          {config.classes.map(c => (
            <span key={c.id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-stone-100 text-stone-700">
              {c.nom} ({config.filieres.find(f => f.id === c.filiereId)?.nom}) <button onClick={() => removeClasse(c.id)}><X size={12} /></button>
            </span>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-base">Matières</h3>
          <Btn variant="outline" small onClick={() => setShowImportModules(true)}><FileUp size={13} /> Importer depuis Word</Btn>
        </div>
        <p className="text-xs text-stone-400 mb-3">Une matière de « tronc commun » est suivie par toutes les filières. Une matière « spécifique » n'appartient qu'à une seule filière.</p>
        <div className="stats-grid-5 mb-3 items-end">
          <Field label="Nom de la matière"><input className={inputCls} value={newMatiere.nom} onChange={(e) => setNewMatiere({ ...newMatiere, nom: e.target.value })} /></Field>
          <Field label="Code officiel (optionnel)" help="Code utilisé sur les relevés officiels MINEFOP (ex : SD23). Laisse vide si tu n'en as pas."><input className={inputCls} value={newMatiere.code} onChange={(e) => setNewMatiere({ ...newMatiere, code: e.target.value.toUpperCase() })} placeholder="Ex : SD23" /></Field>
          <Field label="Coefficient" help="Poids de la matière dans le calcul de la moyenne générale. Plus il est élevé, plus la matière compte."><input type="number" min="1" className={inputCls} value={newMatiere.coefficient} onChange={(e) => setNewMatiere({ ...newMatiere, coefficient: e.target.value })} /></Field>
          <Field label="Portée">
            <select className={inputCls} value={newMatiere.troncCommun ? "tronc" : "specifique"} onChange={(e) => setNewMatiere({ ...newMatiere, troncCommun: e.target.value === "tronc" })}>
              <option value="tronc">Tronc commun</option>
              <option value="specifique">Spécifique à une filière</option>
            </select>
          </Field>
          {!newMatiere.troncCommun && (
            <Field label="Filière">
              <select className={inputCls} value={newMatiere.filiereId} onChange={(e) => setNewMatiere({ ...newMatiere, filiereId: e.target.value })}>
                <option value="">— Choisir —</option>
                {config.filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
              </select>
            </Field>
          )}
          <Btn onClick={addMatiere}><Plus size={15} /> Ajouter</Btn>
        </div>
        <div className="flex flex-wrap gap-2">
          {config.matieres.map(m => (
            <span key={m.id} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-stone-100 text-stone-700">
              {m.code ? <span className="font-mono text-stone-500">{m.code}</span> : null} {m.nom} (coef. {m.coefficient}) <span className="text-stone-400">— {m.troncCommun ? "tronc commun" : config.filieres.find(f => f.id === m.filiereId)?.nom || "?"}</span>
              <button onClick={() => removeMatiere(m.id)}><X size={12} /></button>
            </span>
          ))}
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-serif text-base mb-1 flex items-center gap-2"><Wallet size={16} /> Frais de scolarité par filière (FCFA)</h3>
        <p className="text-xs text-stone-400 mb-4">Montant total annuel attendu, et montant de la 1ère tranche exigée à l'inscription.</p>
        <div className="space-y-3">
          {config.filieres.map(f => {
            const val = config.fraisParFiliere?.[f.id] || {};
            return (
              <div key={f.id} className="form-grid-3 items-end">
                <p className="text-sm text-stone-700 font-medium">{f.nom}</p>
                <Field label="Montant total annuel">
                  <input type="number" min="0" className={inputCls} defaultValue={val.total || ""}
                    onBlur={(e) => setConfig({ ...config, fraisParFiliere: { ...config.fraisParFiliere, [f.id]: { ...val, total: Number(e.target.value) } } })}
                    placeholder="Ex : 150000" />
                </Field>
                <Field label="Montant 1ère tranche">
                  <input type="number" min="0" className={inputCls} defaultValue={val.tranche1 || ""}
                    onBlur={(e) => setConfig({ ...config, fraisParFiliere: { ...config.fraisParFiliere, [f.id]: { ...val, tranche1: Number(e.target.value) } } })}
                    placeholder="Ex : 50000" />
                </Field>
              </div>
            );
          })}
        </div>
        {!config.filieres.length && <p className="text-xs text-stone-400">Ajoute d'abord des filières ci-dessus.</p>}
        <div className="mt-4 max-w-xs">
          <Field label="Seuil d'insolvabilité mensuel (FCFA)" help="Montant minimum à payer chaque mois pour ne pas être considéré en situation d'insolvabilité. Propre à chaque établissement, modifiable ici.">
            <input type="number" min="0" className={inputCls} defaultValue={config.seuilInsolvabiliteMensuel}
              onBlur={(e) => setConfig({ ...config, seuilInsolvabiliteMensuel: Number(e.target.value) })} />
          </Field>
        </div>
      </Card>

      <Card className="p-5">
        <h3 className="font-serif text-base mb-1 flex items-center gap-2"><KeyRound size={16} /> Codes d'accès par profil</h3>
        <p className="text-xs text-stone-400 mb-4">Pour ta sécurité, les codes existants ne sont jamais réaffichés en clair. Laisse un champ vide pour ne pas changer le code de ce profil. Utilise des codes plus longs qu'un simple 4 chiffres si possible.</p>
        <div className="stats-grid-4 gap-3">
          {Object.keys(ROLES).map(r => (
            <Field key={r} label={`Nouveau code — ${ROLES[r].label}`}>
              <input type="password" className={inputCls} value={nouveauxCodes[r]} onChange={(e) => setNouveauxCodes({ ...nouveauxCodes, [r]: e.target.value })} placeholder="Laisser vide = inchangé" />
            </Field>
          ))}
        </div>
        <div className="mt-3"><Btn onClick={saveCodes}><Check size={15} /> Mettre à jour les codes renseignés</Btn></div>
      </Card>

      {(role === "chef" || role === "promoteur") && <PassageAnneeCard store={store} role={role} />}
      {(role === "chef" || role === "promoteur") && <ReinitialisationCard store={store} role={role} />}

      {showImportFilieres && (
        <ImportFilieresModal existantes={config.filieres} onImport={(nouvelles) => { setConfig({ ...config, filieres: [...config.filieres, ...nouvelles] }); setShowImportFilieres(false); }} onClose={() => setShowImportFilieres(false)} />
      )}
      {showImportModules && (
        <ImportModulesWordModal filieres={config.filieres} existantes={config.matieres} onImport={(nouvelles) => { setConfig({ ...config, matieres: [...config.matieres, ...nouvelles] }); setShowImportModules(false); }} onClose={() => setShowImportModules(false)} />
      )}
    </div>
  );
}

function PassageAnneeCard({ store, role }) {
  const { config, setConfig, apprenants } = store;
  const [nouvelleAnnee, setNouvelleAnnee] = useState(() => {
    const m = String(config.anneeAcademique || "").match(/(\d{4})-(\d{4})/);
    return m ? `${Number(m[1]) + 1}-${Number(m[2]) + 1}` : "";
  });
  const [diplomes, setDiplomes] = useState({});
  const [confirmText, setConfirmText] = useState("");
  const [fait, setFait] = useState(false);

  const actifs = apprenants.filter(a => a.statut === "actif");

  function toggle(id) { setDiplomes({ ...diplomes, [id]: !diplomes[id] }); }

  function valider() {
    if (confirmText.trim().toUpperCase() !== "NOUVELLE ANNEE") return;
    if (!nouvelleAnnee.trim()) return;
    const nbDiplomes = actifs.filter(a => diplomes[a.id]).length;
    store.setApprenants(apprenants.map(a => diplomes[a.id] ? { ...a, statut: "diplome" } : a));
    setConfig({ ...config, anneeAcademique: nouvelleAnnee.trim() });
    enregistrerActivite(store, role, "Passage à l'année académique suivante", `${nouvelleAnnee} — ${nbDiplomes} apprenant(s) marqué(s) diplômé(s), ${actifs.length - nbDiplomes} apprenant(s) continuent`);
    setConfirmText("");
    setFait(true);
    setTimeout(() => setFait(false), 5000);
  }

  return (
    <Card className="p-5 border-2 border-[#1B4332] mt-6">
      <h3 className="font-serif text-base mb-1 flex items-center gap-2"><Calendar size={16} className="text-[#1B4332]" /> Passage à l'année académique suivante</h3>
      <p className="text-xs text-stone-400 mb-4">
        Rien n'est supprimé : tout l'historique (notes, paiements, séances, attestations) reste consultable. Cette action change simplement l'année académique en cours (utilisée pour les nouveaux matricules) et marque comme « diplômés » les apprenants qui terminent leur formation — les autres restent actifs pour la nouvelle année.
      </p>
      <Field label="Nouvelle année académique"><input className={`${inputCls} max-w-xs`} value={nouvelleAnnee} onChange={(e) => setNouvelleAnnee(e.target.value)} placeholder="Ex : 2027-2028" /></Field>

      <p className="text-sm text-stone-600 mt-4 mb-2">Coche les apprenants actifs qui <span className="font-medium">terminent</span> leur formation cette année (les autres seront considérés comme continuant) :</p>
      <div className="max-h-64 overflow-y-auto border border-stone-200 rounded-lg divide-y divide-stone-100">
        {actifs.length ? actifs.map(a => (
          <label key={a.id} className="flex items-center justify-between px-3 py-2 text-sm cursor-pointer hover:bg-stone-50">
            <span>{a.nom} {a.prenom} <span className="text-stone-400 font-mono text-xs">({a.matricule})</span></span>
            <input type="checkbox" checked={!!diplomes[a.id]} onChange={() => toggle(a.id)} className="w-4 h-4" />
          </label>
        )) : <p className="text-sm text-stone-400 p-3">Aucun apprenant actif.</p>}
      </div>

      <div className="mt-4 max-w-xs">
        <Field label='Tape "NOUVELLE ANNEE" pour confirmer'>
          <input className={inputCls} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="NOUVELLE ANNEE" />
        </Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Btn onClick={valider}><ArrowRight size={15} /> Valider le passage d'année</Btn>
        {fait && <Badge color="#2F6F4E">Passage effectué</Badge>}
      </div>
    </Card>
  );
}

function ReinitialisationCard({ store, role }) {
  const [garderConfig, setGarderConfig] = useState(true);
  const [confirmText, setConfirmText] = useState("");
  const [fait, setFait] = useState(false);

  function reinitialiser() {
    if (confirmText.trim().toUpperCase() !== "REINITIALISER") return;
    store.setApprenants([]);
    store.setFormateurs([]);
    store.setNotes([]);
    store.setIncidents([]);
    store.setEvenements([]);
    store.setPaiements([]);
    store.setSeances([]);
    store.setMentions([]);
    store.setSuggestions([]);
    store.setAppels([]);
    store.setCreneaux([]);
    store.setStages([]);
    if (!garderConfig) store.setConfig(DEFAULT_CONFIG);
    enregistrerActivite(store, role, "Réinitialisation des données", garderConfig ? "Données effacées — configuration conservée" : "Réinitialisation complète, configuration incluse");
    setConfirmText("");
    setFait(true);
    setTimeout(() => setFait(false), 4000);
  }

  return (
    <Card className="p-5 border-2 border-[#B3402E] mt-6">
      <h3 className="font-serif text-base mb-1 flex items-center gap-2"><AlertTriangle size={16} className="text-[#B3402E]" /> Zone de réinitialisation</h3>
      <p className="text-xs text-stone-400 mb-4">Efface toutes les données (apprenants, notes, paiements, incidents, agenda, séances, talents, suggestions, appels, emploi du temps, stages). Utile pour repartir propre après une phase de test. Cette action est irréversible — pense à exporter tes données en Excel avant si besoin.</p>
      <label className="flex items-center gap-2 text-sm text-stone-600 cursor-pointer mb-3">
        <input type="checkbox" checked={garderConfig} onChange={(e) => setGarderConfig(e.target.checked)} className="w-4 h-4" />
        Conserver la configuration (filières, matières, classes, codes d'accès)
      </label>
      <Field label='Tape "REINITIALISER" pour confirmer'>
        <input className={inputCls} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="REINITIALISER" />
      </Field>
      <div className="mt-3 flex items-center gap-3">
        <Btn variant="danger" onClick={reinitialiser}><Trash2 size={15} /> Réinitialiser les données</Btn>
        {fait && <Badge color="#2F6F4E">Données réinitialisées</Badge>}
      </div>
    </Card>
  );
}

/* ---------- IMPORT FILIÈRES (Excel/CSV) — depuis n'importe quel fichier ---------- */
function ImportFilieresModal({ existantes, onImport, onClose }) {
  const [step, setStep] = useState(1);
  const [headers, setHeaders] = useState([]);
  const [rows, setRows] = useState([]);
  const [colonneFiliere, setColonneFiliere] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [candidats, setCandidats] = useState([]); // { nom, abreviation, type, dureeMois, selected }

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: "binary" });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json(sheet, { defval: "" });
        if (!json.length) { setError("Le fichier semble vide."); return; }
        const hdrs = Object.keys(json[0]);
        setHeaders(hdrs);
        setRows(json);
        const auto = hdrs.find(h => /fili[eè]re|sp[eé]cialit[eé]/i.test(h));
        setColonneFiliere(auto || "");
        setStep(2);
      } catch { setError("Impossible de lire ce fichier. Formats acceptés : .xlsx, .xls, .csv"); }
    };
    reader.readAsBinaryString(file);
  }

  function extraireCandidats() {
    if (!colonneFiliere) { setError("Choisis la colonne qui contient le nom de la filière."); return; }
    const nomsExistants = new Set(existantes.map(f => f.nom.toLowerCase().trim()));
    const vus = new Set();
    const liste = [];
    rows.forEach(r => {
      const nom = String(r[colonneFiliere] || "").trim();
      if (!nom) return;
      const cle = nom.toLowerCase();
      if (vus.has(cle) || nomsExistants.has(cle)) return;
      vus.add(cle);
      liste.push({ nom, abreviation: suggererAbreviation(nom), type: "longue", dureeMois: 12, selected: true });
    });
    if (!liste.length) { setError("Aucune nouvelle filière trouvée dans cette colonne (peut-être déjà toutes importées)."); return; }
    setError("");
    setCandidats(liste);
    setStep(3);
  }

  function updateCandidat(i, patch) { setCandidats(candidats.map((c, idx) => idx === i ? { ...c, ...patch } : c)); }

  function confirmer() {
    const nouvelles = candidats.filter(c => c.selected && c.nom.trim()).map(c => ({
      id: uid(), nom: c.nom.toUpperCase().trim(), abreviation: c.abreviation.toUpperCase().trim() || suggererAbreviation(c.nom),
      type: c.type, dureeMois: c.type === "courte" ? Number(c.dureeMois) || 1 : 12,
    }));
    onImport(nouvelles);
  }

  return (
    <Modal title="Importer des filières" onClose={onClose}>
      {step === 1 && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center">
            <FileSpreadsheet size={28} className="mx-auto text-stone-400 mb-3" />
            <p className="text-sm text-stone-600 mb-2">N'importe quel fichier Excel/CSV contenant une colonne "filière"</p>
            <p className="text-xs text-stone-400 mb-3">Ton fichier apprenants fonctionne très bien : on n'en extraira que les noms de filières distincts.</p>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-medium cursor-pointer hover:bg-[#153728]">
              <Upload size={15} /> Choisir un fichier
              <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFile} />
            </label>
          </div>
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-sm text-stone-600">Fichier <span className="font-medium">{fileName}</span> — {rows.length} ligne(s), {headers.length} colonne(s) détectée(s).</p>
          <Field label="Quelle colonne contient le nom de la filière ?">
            <select className={inputCls} value={colonneFiliere} onChange={(e) => setColonneFiliere(e.target.value)}>
              <option value="">— Choisir une colonne —</option>
              {headers.map(h => <option key={h} value={h}>{h}</option>)}
            </select>
          </Field>
          <div>
            <p className="text-xs text-stone-500 mb-2">Aperçu des 5 premières lignes de ton fichier :</p>
            <div className="overflow-x-auto border border-stone-200 rounded-lg">
              <table className="text-xs w-full">
                <thead className="bg-stone-50"><tr>{headers.map(h => <th key={h} className={`px-2 py-1.5 text-left whitespace-nowrap ${h === colonneFiliere ? "bg-[#C89B3C]/20 font-semibold" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.slice(0, 5).map((r, i) => (
                    <tr key={i} className="border-t border-stone-100">{headers.map(h => <td key={h} className={`px-2 py-1.5 whitespace-nowrap ${h === colonneFiliere ? "bg-[#C89B3C]/10" : ""}`}>{String(r[h])}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
            <Btn onClick={extraireCandidats}><ArrowRight size={15} /> Voir les filières trouvées</Btn>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <p className="text-sm text-stone-600">{candidats.length} filière(s) distincte(s) trouvée(s). Vérifie les abréviations suggérées (modifiables) et le type, puis confirme.</p>
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {candidats.map((c, i) => (
              <div key={i} className="flex items-center gap-2 border border-stone-200 rounded-lg p-2">
                <input type="checkbox" checked={c.selected} onChange={(e) => updateCandidat(i, { selected: e.target.checked })} className="w-4 h-4 shrink-0" />
                <input className={`${inputCls} flex-1`} value={c.nom} onChange={(e) => updateCandidat(i, { nom: e.target.value })} />
                <input className={`${inputCls} w-24 font-mono`} value={c.abreviation} onChange={(e) => updateCandidat(i, { abreviation: e.target.value.toUpperCase() })} />
                <select className={`${inputCls} w-32`} value={c.type} onChange={(e) => updateCandidat(i, { type: e.target.value })}>
                  <option value="longue">Longue</option>
                  <option value="courte">Courte</option>
                </select>
                {c.type === "courte" && (
                  <select className={`${inputCls} w-24`} value={c.dureeMois} onChange={(e) => updateCandidat(i, { dureeMois: e.target.value })}>
                    {[1, 2, 3, 4, 5, 6].map(m => <option key={m} value={m}>{m} mois</option>)}
                  </select>
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
            <Btn onClick={confirmer}><Check size={15} /> Importer {candidats.filter(c => c.selected).length} filière(s)</Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ---------- IMPORT MODULES PAR FILIÈRE (Word) ---------- */
function ImportModulesWordModal({ filieres, existantes, onImport, onClose }) {
  const [step, setStep] = useState(1);
  const [sections, setSections] = useState([]);
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");

  function handleFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setError("");
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const result = await mammoth.extractRawText({ arrayBuffer: evt.target.result });
        const parsed = parseModulesWord(result.value, filieres);
        if (!parsed.length) { setError("Aucun module reconnu. Assure-toi que le document contient des titres de section (ex : « Filière : Informatique » ou « Tronc commun ») suivis d'une liste de modules."); return; }
        setSections(parsed);
        setStep(2);
      } catch { setError("Impossible de lire ce fichier Word (.docx)."); }
    };
    reader.readAsArrayBuffer(file);
  }

  function updateSectionAssignment(idx, value) {
    setSections(sections.map((s, i) => i === idx ? { ...s, assignment: value } : s));
  }
  function toggleModule(si, mi) {
    setSections(sections.map((s, i) => i === si ? { ...s, modules: s.modules.map((m, j) => j === mi ? { ...m, selected: !m.selected } : m) } : s));
  }
  function updateModule(si, mi, patch) {
    setSections(sections.map((s, i) => i === si ? { ...s, modules: s.modules.map((m, j) => j === mi ? { ...m, ...patch } : m) } : s));
  }

  function confirmer() {
    const existants = new Set(existantes.map(m => `${m.nom.toLowerCase().trim()}|${m.filiereId || "tronc"}`));
    const nouvelles = [];
    sections.forEach(s => {
      if (!s.assignment) return;
      const filiereId = s.assignment === "tronc" ? null : s.assignment;
      s.modules.forEach(m => {
        if (!m.selected || !m.nom.trim()) return;
        const cle = `${m.nom.toLowerCase().trim()}|${filiereId || "tronc"}`;
        if (existants.has(cle)) return;
        nouvelles.push({ id: uid(), nom: m.nom.trim(), coefficient: Number(m.coefficient) || 1, troncCommun: s.assignment === "tronc", filiereId });
        existants.add(cle);
      });
    });
    onImport(nouvelles);
  }

  return (
    <Modal title="Importer les modules par filière (Word)" onClose={onClose}>
      {step === 1 && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-stone-300 rounded-xl p-8 text-center">
            <FileUp size={28} className="mx-auto text-stone-400 mb-3" />
            <p className="text-sm text-stone-600 mb-2">Fichier Word (.docx) listant les modules par filière</p>
            <p className="text-xs text-stone-400 mb-3">Exemple attendu :<br />« Filière : Informatique » puis une liste à puces des modules (coefficient entre parenthèses, optionnel). Utilise « Tronc commun » pour les matières communes.</p>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B4332] text-white text-sm font-medium cursor-pointer hover:bg-[#153728]">
              <Upload size={15} /> Choisir un fichier .docx
              <input type="file" accept=".docx" className="hidden" onChange={handleFile} />
            </label>
          </div>
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
        </div>
      )}
      {step === 2 && (
        <div className="space-y-5">
          <p className="text-sm text-stone-600">Fichier <span className="font-medium">{fileName}</span> — {sections.length} section(s) détectée(s). Vérifie l'association et décoche ce qui n'est pas un module.</p>
          {sections.map((s, si) => (
            <div key={si} className="border border-stone-200 rounded-lg p-3">
              <div className="flex items-center justify-between mb-2 gap-3">
                <p className="text-sm font-medium text-stone-700">{s.nomSection}</p>
                <select className={`${inputCls} max-w-xs`} value={s.assignment} onChange={(e) => updateSectionAssignment(si, e.target.value)}>
                  <option value="">— Ignorer cette section —</option>
                  <option value="tronc">Tronc commun</option>
                  {filieres.map(f => <option key={f.id} value={f.id}>{f.nom}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                {s.modules.map((m, mi) => (
                  <div key={mi} className="flex items-center gap-2">
                    <input type="checkbox" checked={m.selected} onChange={() => toggleModule(si, mi)} className="w-4 h-4 shrink-0" />
                    <input className={`${inputCls} flex-1`} value={m.nom} onChange={(e) => updateModule(si, mi, { nom: e.target.value })} />
                    <input type="number" min="1" className={`${inputCls} w-20`} value={m.coefficient} onChange={(e) => updateModule(si, mi, { coefficient: e.target.value })} />
                  </div>
                ))}
              </div>
            </div>
          ))}
          {error && <p className="text-xs text-[#B3402E]">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Btn variant="ghost" onClick={onClose}>Annuler</Btn>
            <Btn onClick={confirmer}><ArrowRight size={15} /> Importer les modules sélectionnés</Btn>
          </div>
        </div>
      )}
    </Modal>
  );
}
