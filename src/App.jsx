import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  LayoutDashboard, Users, Package, FileText, Settings, Plus, Trash2,
  Pencil, Printer, X, Search, ChevronRight, Check, Clock, AlertCircle,
  Ban, ArrowLeft, Copy, Wallet, Scale, TrendingUp, TrendingDown
} from "lucide-react";

/* ---------- constantes ---------- */

const CATEGORIES = ["Régie publicitaire", "Impression numérique", "Atelier fabrication", "Autre"];

const STATUTS = {
  devis: { label: "Devis", color: "#5B6472", bg: "#EAEDF1" },
  envoyee: { label: "Envoyée", color: "#B2540A", bg: "#FFE9D9" },
  payee: { label: "Payée", color: "#1F7A4D", bg: "#DFF3E7" },
  annulee: { label: "Annulée", color: "#9A2F2F", bg: "#FBE3E3" },
};

const DEFAULT_SETTINGS = {
  nom: "Mon Entreprise",
  slogan: "Communication • Impression • Fabrication",
  adresse: "Bamako, Mali",
  telephone: "",
  email: "",
  rccm: "",
  nif: "",
  devise: "FCFA",
  tauxTva: 18,
};

const ARCANCIEL_SETTINGS = {
  nom: "Arcanciel.com",
  slogan: "Aux bons endroits, aux bons moments !",
  adresse: "Bamako, Mali",
  telephone: "85 00 14 14",
  email: "",
  rccm: "",
  nif: "",
  devise: "FCFA",
  tauxTva: 18,
};

const uid = () => Math.random().toString(36).slice(2, 10);

// Prestations reprises du kakemono de l'entreprise — prix à ajuster dans le Catalogue.
const ARCANCIEL_CATALOGUE = [
  ["Location de panneaux publicitaires grand format", "Régie publicitaire", "mois"],
  ["Location de panneaux publicitaires classiques", "Régie publicitaire", "mois"],
  ["Location de panneaux publicitaires rooftop", "Régie publicitaire", "mois"],
  ["Location de panneaux écrans LED", "Régie publicitaire", "mois"],
  ["Location de vélo publicitaire", "Régie publicitaire", "mois"],
  ["Habillage de murs grand format", "Impression numérique", "m²"],
  ["Branding publicitaire sur véhicule", "Impression numérique", "véhicule"],
  ["Habillage d'immeuble", "Impression numérique", "m²"],
  ["Adhésif micro perforé", "Impression numérique", "m²"],
  ["Banderole / stand", "Impression numérique", "pièce"],
  ["Affiche", "Impression numérique", "pièce"],
  ["Kakemono", "Impression numérique", "pièce"],
  ["Dépliant / brochure", "Impression numérique", "pièce"],
  ["Carte de visite", "Impression numérique", "lot"],
  ["Décoration intérieure & extérieure", "Impression numérique", "prestation"],
  ["Enseigne lumineuse en lettres 3D", "Atelier fabrication", "pièce"],
  ["Habillage de façade en alucobond (aluminium)", "Atelier fabrication", "m²"],
  ["Enseigne (tous genres)", "Atelier fabrication", "pièce"],
  ["Totem (aluminium, plexi, bâche)", "Atelier fabrication", "pièce"],
  ["Caisson lumineux", "Atelier fabrication", "pièce"],
  ["Fabrication de boîte ATM", "Atelier fabrication", "pièce"],
].map(([nom, categorie, unite]) => ({ id: uid(), nom, categorie, unite, prix: 0 }));

const CATEGORIES_CHARGES = [
  "Matières premières / fournitures",
  "Atelier & production",
  "Location & régie (panneaux, emplacements)",
  "Salaires & personnel",
  "Transport & carburant",
  "Loyer & charges locatives",
  "Communication & marketing",
  "Impôts & taxes",
  "Autre",
];

const MODES_PAIEMENT = ["Espèces", "Mobile money", "Virement / chèque"];

const formatMontant = (n, devise) => {
  const v = Math.round((Number(n) || 0));
  return v.toLocaleString("fr-FR").replace(/\u202f/g, " ") + " " + devise;
};

const todayISO = () => new Date().toISOString().slice(0, 10);

/* ---------- stockage ---------- */

async function loadKey(key, fallback) {
  try {
    const res = await window.storage.get(key, false);
    if (res && res.value != null) return JSON.parse(res.value);
    return fallback;
  } catch (e) {
    return fallback;
  }
}
async function saveKey(key, value) {
  try {
    await window.storage.set(key, JSON.stringify(value), false);
  } catch (e) {
    console.error("Erreur de sauvegarde", key, e);
  }
}

/* ---------- app ---------- */

export default function App() {
  const [ready, setReady] = useState(false);
  const [vue, setVue] = useState("dashboard");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [clients, setClients] = useState([]);
  const [catalogue, setCatalogue] = useState([]);
  const [factures, setFactures] = useState([]);
  const [charges, setCharges] = useState([]);
  const [factureOuverte, setFactureOuverte] = useState(null); // id en édition/preview
  const [modeFacture, setModeFacture] = useState(null); // 'edit' | 'view'
  const [toast, setToast] = useState(null);

  useEffect(() => {
    (async () => {
      let [s, c, cat, f, ch] = await Promise.all([
        loadKey("settings", DEFAULT_SETTINGS),
        loadKey("clients", []),
        loadKey("catalogue", []),
        loadKey("factures", []),
        loadKey("charges", []),
      ]);
      // Premier lancement : pré-remplir avec les informations et prestations d'Arcanciel.com
      if (s && s.nom === DEFAULT_SETTINGS.nom) s = ARCANCIEL_SETTINGS;
      if (cat && cat.length === 0) cat = ARCANCIEL_CATALOGUE;
      setSettings(s);
      setClients(c);
      setCatalogue(cat);
      setFactures(f);
      setCharges(ch);
      setReady(true);
    })();
  }, []);

  useEffect(() => { if (ready) saveKey("settings", settings); }, [settings, ready]);
  useEffect(() => { if (ready) saveKey("clients", clients); }, [clients, ready]);
  useEffect(() => { if (ready) saveKey("catalogue", catalogue); }, [catalogue, ready]);
  useEffect(() => { if (ready) saveKey("factures", factures); }, [factures, ready]);
  useEffect(() => { if (ready) saveKey("charges", charges); }, [charges, ready]);

  const notify = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  const ouvrirFacture = (id, mode) => {
    setFactureOuverte(id);
    setModeFacture(mode);
  };
  const fermerFacture = () => {
    setFactureOuverte(null);
    setModeFacture(null);
  };

  if (!ready) {
    return (
      <div style={{ ...styles.root, alignItems: "center", justifyContent: "center", display: "flex" }}>
        <FontLoader />
        <div style={{ color: STYLE.ink, fontFamily: STYLE.fontBody }}>Chargement de l'atelier…</div>
      </div>
    );
  }

  if (factureOuverte !== null) {
    const f = factures.find((x) => x.id === factureOuverte);
    if (f) {
      return (
        <div style={styles.root}>
          <FontLoader />
          <FactureEditeur
            facture={f}
            mode={modeFacture}
            clients={clients}
            catalogue={catalogue}
            settings={settings}
            onClose={fermerFacture}
            onSave={(updated) => {
              setFactures((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
              notify("Facture enregistrée");
              ouvrirFacture(updated.id, "view");
            }}
            onEdit={() => setModeFacture("edit")}
            onChangeStatut={(id, statut) => {
              setFactures((prev) => prev.map((x) => (x.id === id ? { ...x, statut } : x)));
              notify("Statut mis à jour");
            }}
          />
        </div>
      );
    }
  }

  return (
    <div style={styles.root}>
      <FontLoader />
      <div style={styles.shell}>
        <Sidebar vue={vue} setVue={setVue} nomEntreprise={settings.nom} />
        <main style={styles.main}>
          {vue === "dashboard" && (
            <Dashboard
              factures={factures}
              clients={clients}
              settings={settings}
              onOuvrir={(id) => ouvrirFacture(id, "view")}
              onNouvelle={() => {
                const nf = nouvelleFacture(factures, settings);
                setFactures((p) => [nf, ...p]);
                ouvrirFacture(nf.id, "edit");
              }}
            />
          )}
          {vue === "clients" && (
            <ClientsVue clients={clients} setClients={setClients} notify={notify} />
          )}
          {vue === "catalogue" && (
            <CatalogueVue catalogue={catalogue} setCatalogue={setCatalogue} settings={settings} notify={notify} />
          )}
          {vue === "factures" && (
            <FacturesVue
              factures={factures}
              setFactures={setFactures}
              clients={clients}
              settings={settings}
              onOuvrir={ouvrirFacture}
              onNouvelle={() => {
                const nf = nouvelleFacture(factures, settings);
                setFactures((p) => [nf, ...p]);
                ouvrirFacture(nf.id, "edit");
              }}
              notify={notify}
            />
          )}
          {vue === "charges" && (
            <ChargesVue charges={charges} setCharges={setCharges} settings={settings} notify={notify} />
          )}
          {vue === "bilan" && (
            <BilanVue factures={factures} charges={charges} settings={settings} />
          )}
          {vue === "parametres" && (
            <ParametresVue settings={settings} setSettings={setSettings} notify={notify} />
          )}
        </main>
      </div>
      {toast && <div style={styles.toast}>{toast}</div>}
    </div>
  );
}

function nouvelleFacture(factures, settings) {
  const annee = new Date().getFullYear();
  const numero = `DE-${annee}-${String(factures.length + 1).padStart(4, "0")}`;
  return {
    id: uid(),
    numero,
    clientId: "",
    date: todayISO(),
    echeance: "",
    statut: "devis",
    lignes: [],
    tauxTva: settings.tauxTva,
    remise: 0,
    notes: "",
  };
}

/* ---------- polices ---------- */

const STYLE = {
  paper: "#EEF1F4",
  paperCard: "#FFFFFF",
  ink: "#1B2430",
  inkSoft: "#5B6472",
  accent: "#FF5A1F",
  accentSoft: "#FFE4D6",
  line: "#D3D9DF",
  fontDisplay: "'Barlow Condensed', sans-serif",
  fontBody: "'Inter', sans-serif",
  fontMono: "'IBM Plex Mono', monospace",
};

function FontLoader() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
      * { box-sizing: border-box; }
      body { margin: 0; }
      ::-webkit-scrollbar { width: 8px; height: 8px; }
      ::-webkit-scrollbar-thumb { background: #C7CDD4; border-radius: 8px; }
      input, select, textarea, button { font-family: 'Inter', sans-serif; }
      input:focus, select:focus, textarea:focus, button:focus-visible {
        outline: 2px solid ${STYLE.accent}; outline-offset: 1px;
      }
      table { border-collapse: collapse; width: 100%; }
      @media print {
        .no-print { display: none !important; }
        .print-sheet { box-shadow: none !important; margin: 0 !important; }
      }
    `}</style>
  );
}

const styles = {
  root: {
    minHeight: "100vh",
    background: STYLE.paper,
    color: STYLE.ink,
    fontFamily: STYLE.fontBody,
  },
  shell: { display: "flex", minHeight: "100vh" },
  main: { flex: 1, padding: "28px 32px", minWidth: 0 },
  toast: {
    position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)",
    background: STYLE.ink, color: "#fff", padding: "10px 18px", borderRadius: 6,
    fontSize: 14, fontWeight: 500, boxShadow: "0 8px 24px rgba(0,0,0,.2)", zIndex: 100,
  },
};

/* ---------- sidebar ---------- */

function Sidebar({ vue, setVue, nomEntreprise }) {
  const items = [
    { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    { id: "factures", label: "Devis & Factures", icon: FileText },
    { id: "clients", label: "Clients", icon: Users },
    { id: "catalogue", label: "Catalogue", icon: Package },
    { id: "charges", label: "Charges", icon: Wallet },
    { id: "bilan", label: "Bilan", icon: Scale },
    { id: "parametres", label: "Paramètres", icon: Settings },
  ];
  return (
    <aside className="no-print" style={{
      width: 232, flexShrink: 0, background: STYLE.ink, color: "#fff",
      padding: "26px 18px", display: "flex", flexDirection: "column", gap: 28,
    }}>
      <div>
        <div style={{
          fontFamily: STYLE.fontDisplay, fontWeight: 700, fontSize: 26, letterSpacing: 0.5,
          lineHeight: 1, display: "flex", alignItems: "baseline", gap: 6,
        }}>
          <span style={{ color: STYLE.accent }}>●</span> Facturo
        </div>
        <div style={{ fontSize: 11, color: "#9AA5B1", marginTop: 6, textTransform: "uppercase", letterSpacing: 1 }}>
          {nomEntreprise}
        </div>
      </div>
      <nav style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map((it) => {
          const active = vue === it.id;
          const Icon = it.icon;
          return (
            <button
              key={it.id}
              onClick={() => setVue(it.id)}
              style={{
                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                background: active ? "rgba(255,90,31,0.16)" : "transparent",
                borderLeft: active ? `3px solid ${STYLE.accent}` : "3px solid transparent",
                color: active ? "#fff" : "#B7C0CB", border: "none", borderRadius: 4,
                fontSize: 14, fontWeight: 500, textAlign: "left", cursor: "pointer",
              }}
            >
              <Icon size={17} />
              {it.label}
            </button>
          );
        })}
      </nav>
      <div style={{ marginTop: "auto", fontSize: 11, color: "#6B7684", lineHeight: 1.5 }}>
        Atelier de facturation — outil interne, données conservées automatiquement.
      </div>
    </aside>
  );
}

/* ---------- petits composants ui ---------- */

function Badge({ statut }) {
  const s = STATUTS[statut] || STATUTS.devis;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px",
      borderRadius: 20, fontSize: 12, fontWeight: 600, color: s.color, background: s.bg,
    }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: s.color, display: "inline-block" }} />
      {s.label}
    </span>
  );
}

function Card({ children, style }) {
  return (
    <div style={{
      background: STYLE.paperCard, border: `1px solid ${STYLE.line}`, borderRadius: 8,
      padding: 20, ...style,
    }}>
      {children}
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", icon: Icon, style, type = "button", disabled }) {
  const base = {
    display: "inline-flex", alignItems: "center", gap: 7, padding: "9px 16px",
    borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
    border: "1px solid transparent", opacity: disabled ? 0.5 : 1, transition: "opacity .15s",
  };
  const variants = {
    primary: { background: STYLE.ink, color: "#fff" },
    accent: { background: STYLE.accent, color: "#fff" },
    ghost: { background: "transparent", color: STYLE.ink, border: `1px solid ${STYLE.line}` },
    danger: { background: "transparent", color: "#9A2F2F", border: `1px solid #F1C9C9` },
  };
  return (
    <button type={type} disabled={disabled} onClick={onClick} style={{ ...base, ...variants[variant], ...style }}>
      {Icon && <Icon size={15} />}
      {children}
    </button>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 13, fontWeight: 500, color: STYLE.inkSoft }}>
      {label}
      {children}
    </label>
  );
}

const inputStyle = {
  padding: "9px 11px", borderRadius: 6, border: `1px solid ${STYLE.line}`, fontSize: 14,
  color: STYLE.ink, background: "#fff", width: "100%",
};

/* ---------- dashboard ---------- */

function Dashboard({ factures, clients, settings, onOuvrir, onNouvelle }) {
  const stats = useMemo(() => {
    let ca = 0, attente = 0, nb = factures.length;
    factures.forEach((f) => {
      const total = calculerTotal(f).ttc;
      if (f.statut === "payee") ca += total;
      if (f.statut === "envoyee") attente += total;
    });
    return { ca, attente, nb };
  }, [factures]);

  const recentes = [...factures]
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, 6);

  return (
    <div>
      <PageHeader
        eyebrow="Vue d'ensemble"
        title="Tableau de bord"
        subtitle={`Aperçu de l'activité de ${settings.nom}`}
        action={<Btn variant="accent" icon={Plus} onClick={onNouvelle}>Nouveau devis</Btn>}
      />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 24 }}>
        <StatCard label="Encaissé (factures payées)" value={formatMontant(stats.ca, settings.devise)} accent />
        <StatCard label="En attente de paiement" value={formatMontant(stats.attente, settings.devise)} />
        <StatCard label="Devis & factures émis" value={stats.nb} />
      </div>
      <Card>
        <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 20, fontWeight: 600, marginBottom: 14 }}>
          Activité récente
        </div>
        {recentes.length === 0 ? (
          <EmptyState text="Rien à afficher pour l'instant. Crée un premier devis pour commencer." />
        ) : (
          <table>
            <thead>
              <tr style={rowHeadStyle}>
                <th style={thStyle}>Réf.</th>
                <th style={thStyle}>Client</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Statut</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Montant</th>
              </tr>
            </thead>
            <tbody>
              {recentes.map((f) => (
                <tr key={f.id} style={rowStyle} onClick={() => onOuvrir(f.id)} className="hoverRow">
                  <td style={{ ...tdStyle, fontFamily: STYLE.fontMono }}>{f.numero}</td>
                  <td style={tdStyle}>{nomClient(clients, f.clientId)}</td>
                  <td style={tdStyle}>{formatDate(f.date)}</td>
                  <td style={tdStyle}><Badge statut={f.statut} /></td>
                  <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono }}>
                    {formatMontant(calculerTotal(f).ttc, settings.devise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <Card style={{ borderTop: accent ? `3px solid ${STYLE.accent}` : `3px solid ${STYLE.line}` }}>
      <div style={{ fontSize: 12.5, color: STYLE.inkSoft, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
        {label}
      </div>
      <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 32, fontWeight: 700, marginTop: 8 }}>
        {value}
      </div>
    </Card>
  );
}

function PageHeader({ eyebrow, title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 22 }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 700, color: STYLE.accent, textTransform: "uppercase", letterSpacing: 1.2, marginBottom: 4 }}>
          {eyebrow}
        </div>
        <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 34, fontWeight: 700, lineHeight: 1 }}>{title}</div>
        {subtitle && <div style={{ fontSize: 14, color: STYLE.inkSoft, marginTop: 6 }}>{subtitle}</div>}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div style={{
      padding: "36px 20px", textAlign: "center", color: STYLE.inkSoft, fontSize: 14,
      border: `1px dashed ${STYLE.line}`, borderRadius: 6,
    }}>
      {text}
    </div>
  );
}

const rowHeadStyle = { borderBottom: `2px solid ${STYLE.ink}` };
const rowStyle = { borderBottom: `1px solid ${STYLE.line}`, cursor: "pointer" };
const thStyle = { textAlign: "left", padding: "8px 10px", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.4, color: STYLE.inkSoft };
const tdStyle = { padding: "10px 10px", fontSize: 14 };

function nomClient(clients, id) {
  const c = clients.find((x) => x.id === id);
  return c ? c.nom : "— sans client —";
}
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function calculerTotal(f) {
  const ht = (f.lignes || []).reduce((s, l) => s + (Number(l.qte) || 0) * (Number(l.prix) || 0), 0);
  const remise = ht * ((Number(f.remise) || 0) / 100);
  const htApresRemise = ht - remise;
  const tva = htApresRemise * ((Number(f.tauxTva) || 0) / 100);
  const ttc = htApresRemise + tva;
  return { ht, remise, htApresRemise, tva, ttc };
}

/* ---------- clients ---------- */

function ClientsVue({ clients, setClients, notify }) {
  const [edition, setEdition] = useState(null); // objet client en cours d'édition, ou null
  const [recherche, setRecherche] = useState("");

  const filtres = clients.filter((c) =>
    (c.nom + c.email + c.telephone).toLowerCase().includes(recherche.toLowerCase())
  );

  const sauver = (client) => {
    if (client.id) {
      setClients((prev) => prev.map((c) => (c.id === client.id ? client : c)));
      notify("Client mis à jour");
    } else {
      setClients((prev) => [{ ...client, id: uid() }, ...prev]);
      notify("Client ajouté");
    }
    setEdition(null);
  };

  const supprimer = (id) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    notify("Client supprimé");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Carnet d'adresses"
        title="Clients"
        subtitle={`${clients.length} client${clients.length > 1 ? "s" : ""} enregistré${clients.length > 1 ? "s" : ""}`}
        action={<Btn variant="accent" icon={Plus} onClick={() => setEdition({})}>Ajouter un client</Btn>}
      />
      <div style={{ marginBottom: 16, maxWidth: 320, position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: STYLE.inkSoft }} />
        <input
          placeholder="Rechercher un client…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          style={{ ...inputStyle, paddingLeft: 32 }}
        />
      </div>
      <Card>
        {filtres.length === 0 ? (
          <EmptyState text="Aucun client pour l'instant. Ajoute le premier client de l'entreprise." />
        ) : (
          <table>
            <thead>
              <tr style={rowHeadStyle}>
                <th style={thStyle}>Nom / Structure</th>
                <th style={thStyle}>Téléphone</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Adresse</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtres.map((c) => (
                <tr key={c.id} style={rowStyle}>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{c.nom}</td>
                  <td style={tdStyle}>{c.telephone || "—"}</td>
                  <td style={tdStyle}>{c.email || "—"}</td>
                  <td style={tdStyle}>{c.adresse || "—"}</td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>
                    <button onClick={() => setEdition(c)} style={iconBtnStyle} title="Modifier"><Pencil size={15} /></button>
                    <button onClick={() => supprimer(c.id)} style={{ ...iconBtnStyle, color: "#9A2F2F" }} title="Supprimer"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {edition !== null && (
        <Modal titre={edition.id ? "Modifier le client" : "Ajouter un client"} onClose={() => setEdition(null)}>
          <FormClient client={edition} onSave={sauver} onCancel={() => setEdition(null)} />
        </Modal>
      )}
    </div>
  );
}

const iconBtnStyle = {
  background: "transparent", border: "none", cursor: "pointer", color: STYLE.inkSoft, padding: 6,
};

function FormClient({ client, onSave, onCancel }) {
  const [nom, setNom] = useState(client.nom || "");
  const [telephone, setTelephone] = useState(client.telephone || "");
  const [email, setEmail] = useState(client.email || "");
  const [adresse, setAdresse] = useState(client.adresse || "");

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (nom.trim()) onSave({ ...client, nom, telephone, email, adresse }); }}
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      <Field label="Nom ou raison sociale">
        <input autoFocus style={inputStyle} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Boutique Awa, Société X SARL…" required />
      </Field>
      <Field label="Téléphone">
        <input style={inputStyle} value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="Ex : 70 00 00 00" />
      </Field>
      <Field label="Email">
        <input style={inputStyle} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@exemple.com" />
      </Field>
      <Field label="Adresse">
        <textarea style={{ ...inputStyle, minHeight: 60 }} value={adresse} onChange={(e) => setAdresse(e.target.value)} placeholder="Quartier, ville" />
      </Field>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
        <Btn variant="ghost" onClick={onCancel}>Annuler</Btn>
        <Btn variant="accent" type="submit">Enregistrer</Btn>
      </div>
    </form>
  );
}

function Modal({ titre, onClose, children, wide }) {
  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(27,36,48,0.45)", display: "flex",
      alignItems: "center", justifyContent: "center", zIndex: 50, padding: 20,
    }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#fff", borderRadius: 10, padding: 24, width: wide ? 640 : 420,
          maxWidth: "100%", maxHeight: "88vh", overflowY: "auto",
          boxShadow: "0 20px 60px rgba(0,0,0,.25)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 22, fontWeight: 700 }}>{titre}</div>
          <button onClick={onClose} style={{ ...iconBtnStyle }}><X size={19} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- catalogue ---------- */

function CatalogueVue({ catalogue, setCatalogue, settings, notify }) {
  const [edition, setEdition] = useState(null);
  const [filtreCat, setFiltreCat] = useState("Toutes");

  const items = catalogue.filter((it) => filtreCat === "Toutes" || it.categorie === filtreCat);

  const sauver = (item) => {
    if (item.id) {
      setCatalogue((prev) => prev.map((i) => (i.id === item.id ? item : i)));
      notify("Prestation mise à jour");
    } else {
      setCatalogue((prev) => [{ ...item, id: uid() }, ...prev]);
      notify("Prestation ajoutée au catalogue");
    }
    setEdition(null);
  };
  const supprimer = (id) => {
    setCatalogue((prev) => prev.filter((i) => i.id !== id));
    notify("Prestation supprimée");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Produits & prestations"
        title="Catalogue"
        subtitle="Régie, impression, fabrication — tes tarifs de référence"
        action={<Btn variant="accent" icon={Plus} onClick={() => setEdition({})}>Ajouter une prestation</Btn>}
      />
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {["Toutes", ...CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setFiltreCat(c)}
            style={{
              padding: "7px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${filtreCat === c ? STYLE.ink : STYLE.line}`,
              background: filtreCat === c ? STYLE.ink : "#fff",
              color: filtreCat === c ? "#fff" : STYLE.inkSoft,
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <Card>
        {items.length === 0 ? (
          <EmptyState text="Le catalogue est vide. Ajoute les prestations que l'entreprise facture le plus souvent." />
        ) : (
          <table>
            <thead>
              <tr style={rowHeadStyle}>
                <th style={thStyle}>Désignation</th>
                <th style={thStyle}>Catégorie</th>
                <th style={thStyle}>Unité</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Prix unitaire</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id} style={rowStyle}>
                  <td style={{ ...tdStyle, fontWeight: 600 }}>{it.nom}</td>
                  <td style={tdStyle}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: STYLE.accent }}>{it.categorie}</span>
                  </td>
                  <td style={tdStyle}>{it.unite || "unité"}</td>
                  <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono }}>
                    {formatMontant(it.prix, settings.devise)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right" }}>
                    <button onClick={() => setEdition(it)} style={iconBtnStyle}><Pencil size={15} /></button>
                    <button onClick={() => supprimer(it.id)} style={{ ...iconBtnStyle, color: "#9A2F2F" }}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      {edition !== null && (
        <Modal titre={edition.id ? "Modifier la prestation" : "Ajouter une prestation"} onClose={() => setEdition(null)}>
          <FormCatalogue item={edition} onSave={sauver} onCancel={() => setEdition(null)} />
        </Modal>
      )}
    </div>
  );
}

function FormCatalogue({ item, onSave, onCancel }) {
  const [nom, setNom] = useState(item.nom || "");
  const [categorie, setCategorie] = useState(item.categorie || CATEGORIES[0]);
  const [unite, setUnite] = useState(item.unite || "unité");
  const [prix, setPrix] = useState(item.prix || "");

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (nom.trim()) onSave({ ...item, nom, categorie, unite, prix: Number(prix) || 0 }); }}
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      <Field label="Désignation">
        <input autoFocus style={inputStyle} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Ex : Bâche publicitaire 4x3, Panneau régie 1 mois…" required />
      </Field>
      <Field label="Catégorie">
        <select style={inputStyle} value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Unité">
          <input style={inputStyle} value={unite} onChange={(e) => setUnite(e.target.value)} placeholder="m², pièce, mois…" />
        </Field>
        <Field label="Prix unitaire">
          <input style={inputStyle} type="number" min="0" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder="0" required />
        </Field>
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
        <Btn variant="ghost" onClick={onCancel}>Annuler</Btn>
        <Btn variant="accent" type="submit">Enregistrer</Btn>
      </div>
    </form>
  );
}

/* ---------- factures : liste ---------- */

function FacturesVue({ factures, setFactures, clients, settings, onOuvrir, onNouvelle, notify }) {
  const [filtreStatut, setFiltreStatut] = useState("toutes");

  const items = factures
    .filter((f) => filtreStatut === "toutes" || f.statut === filtreStatut)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const dupliquer = (f) => {
    const copie = { ...f, id: uid(), numero: f.numero + "-copie", statut: "devis" };
    setFactures((prev) => [copie, ...prev]);
    notify("Document dupliqué");
  };
  const supprimer = (id) => {
    setFactures((prev) => prev.filter((f) => f.id !== id));
    notify("Document supprimé");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Documents commerciaux"
        title="Devis & Factures"
        subtitle={`${factures.length} document${factures.length > 1 ? "s" : ""} au total`}
        action={<Btn variant="accent" icon={Plus} onClick={onNouvelle}>Nouveau devis</Btn>}
      />
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {[["toutes", "Tous"], ...Object.entries(STATUTS).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFiltreStatut(k)}
            style={{
              padding: "7px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${filtreStatut === k ? STYLE.ink : STYLE.line}`,
              background: filtreStatut === k ? STYLE.ink : "#fff",
              color: filtreStatut === k ? "#fff" : STYLE.inkSoft,
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <Card>
        {items.length === 0 ? (
          <EmptyState text="Aucun document dans cette catégorie." />
        ) : (
          <table>
            <thead>
              <tr style={rowHeadStyle}>
                <th style={thStyle}>Réf.</th>
                <th style={thStyle}>Client</th>
                <th style={thStyle}>Date</th>
                <th style={thStyle}>Statut</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Montant TTC</th>
                <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((f) => (
                <tr key={f.id} style={rowStyle}>
                  <td style={{ ...tdStyle, fontFamily: STYLE.fontMono, cursor: "pointer" }} onClick={() => onOuvrir(f.id, "view")}>
                    {f.numero}
                  </td>
                  <td style={{ ...tdStyle, cursor: "pointer" }} onClick={() => onOuvrir(f.id, "view")}>{nomClient(clients, f.clientId)}</td>
                  <td style={tdStyle}>{formatDate(f.date)}</td>
                  <td style={tdStyle}><Badge statut={f.statut} /></td>
                  <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono }}>
                    {formatMontant(calculerTotal(f).ttc, settings.devise)}
                  </td>
                  <td style={{ ...tdStyle, textAlign: "right", whiteSpace: "nowrap" }}>
                    <button onClick={() => onOuvrir(f.id, "edit")} style={iconBtnStyle} title="Modifier"><Pencil size={15} /></button>
                    <button onClick={() => dupliquer(f)} style={iconBtnStyle} title="Dupliquer"><Copy size={15} /></button>
                    <button onClick={() => supprimer(f.id)} style={{ ...iconBtnStyle, color: "#9A2F2F" }} title="Supprimer"><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}

/* ---------- éditeur / preview d'une facture ---------- */

function FactureEditeur({ facture, mode, clients, catalogue, settings, onClose, onSave, onEdit, onChangeStatut }) {
  const [f, setF] = useState(facture);
  const editable = mode === "edit";

  useEffect(() => setF(facture), [facture.id]);

  const totaux = calculerTotal(f);

  const majLigne = (idx, patch) => {
    setF((prev) => ({
      ...prev,
      lignes: prev.lignes.map((l, i) => (i === idx ? { ...l, ...patch } : l)),
    }));
  };
  const ajouterLigne = (depuisCatalogue) => {
    const nouvelle = depuisCatalogue
      ? { id: uid(), description: depuisCatalogue.nom, qte: 1, prix: depuisCatalogue.prix }
      : { id: uid(), description: "", qte: 1, prix: 0 };
    setF((prev) => ({ ...prev, lignes: [...prev.lignes, nouvelle] }));
  };
  const supprimerLigne = (idx) => {
    setF((prev) => ({ ...prev, lignes: prev.lignes.filter((_, i) => i !== idx) }));
  };

  const client = clients.find((c) => c.id === f.clientId);

  return (
    <div style={{ padding: "24px 32px", maxWidth: 980, margin: "0 auto" }}>
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <button onClick={onClose} style={{ ...iconBtnStyle, display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 600, color: STYLE.ink }}>
          <ArrowLeft size={17} /> Retour
        </button>
        <div style={{ display: "flex", gap: 10 }}>
          {!editable && (
            <>
              <StatutSelect f={f} onChangeStatut={onChangeStatut} />
              <Btn variant="ghost" icon={Pencil} onClick={onEdit} />
            </>
          )}
          {editable ? (
            <Btn variant="accent" icon={Check} onClick={() => onSave(f)}>Enregistrer</Btn>
          ) : (
            <Btn variant="primary" icon={Printer} onClick={() => window.print()}>Imprimer</Btn>
          )}
        </div>
      </div>

      {editable && (
        <Card style={{ marginBottom: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
            <Field label="Client">
              <select style={inputStyle} value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })}>
                <option value="">— Choisir un client —</option>
                {clients.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
              </select>
            </Field>
            <Field label="Date">
              <input type="date" style={inputStyle} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
            </Field>
            <Field label="Échéance">
              <input type="date" style={inputStyle} value={f.echeance} onChange={(e) => setF({ ...f, echeance: e.target.value })} />
            </Field>
          </div>
        </Card>
      )}

      {/* feuille façon épreuve d'impression */}
      <div className="print-sheet" style={{
        background: "#fff", border: `1px solid ${STYLE.line}`, borderRadius: 4, padding: 40,
        position: "relative", boxShadow: "0 1px 3px rgba(0,0,0,.04)",
      }}>
        <CropMarks />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 30 }}>
          <div>
            <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 28, fontWeight: 700 }}>{settings.nom}</div>
            <div style={{ fontSize: 12.5, color: STYLE.inkSoft, marginTop: 2 }}>{settings.slogan}</div>
            <div style={{ fontSize: 12.5, color: STYLE.inkSoft, marginTop: 8, lineHeight: 1.5 }}>
              {settings.adresse}<br />
              {settings.telephone && <>{settings.telephone}<br /></>}
              {settings.email}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{
              display: "inline-block", fontFamily: STYLE.fontMono, fontSize: 13, fontWeight: 600,
              background: STYLE.accentSoft, color: STYLE.accent, padding: "5px 12px", borderRadius: 4, marginBottom: 8,
            }}>
              N° {f.numero}
            </div>
            <div style={{ fontSize: 12.5, color: STYLE.inkSoft }}>Date : {formatDate(f.date)}</div>
            {f.echeance && <div style={{ fontSize: 12.5, color: STYLE.inkSoft }}>Échéance : {formatDate(f.echeance)}</div>}
            <div style={{ marginTop: 8 }}><Badge statut={f.statut} /></div>
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: STYLE.inkSoft, marginBottom: 4 }}>
            Facturé à
          </div>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{client ? client.nom : "Client non renseigné"}</div>
          {client && (
            <div style={{ fontSize: 13, color: STYLE.inkSoft }}>
              {client.adresse} {client.telephone && `• ${client.telephone}`}
            </div>
          )}
        </div>

        <table style={{ marginBottom: 8 }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${STYLE.ink}` }}>
              <th style={thStyle}>Description</th>
              <th style={{ ...thStyle, textAlign: "right", width: 70 }}>Qté</th>
              <th style={{ ...thStyle, textAlign: "right", width: 130 }}>Prix unit.</th>
              <th style={{ ...thStyle, textAlign: "right", width: 130 }}>Total</th>
              {editable && <th style={{ width: 30 }} />}
            </tr>
          </thead>
          <tbody>
            {f.lignes.map((l, idx) => (
              <tr key={l.id} style={{ borderBottom: `1px solid ${STYLE.line}` }}>
                <td style={tdStyle}>
                  {editable ? (
                    <input style={{ ...inputStyle, border: "none", padding: "4px 0" }} value={l.description}
                      onChange={(e) => majLigne(idx, { description: e.target.value })} placeholder="Description de la prestation" />
                  ) : l.description}
                </td>
                <td style={{ ...tdStyle, textAlign: "right" }}>
                  {editable ? (
                    <input type="number" style={{ ...inputStyle, border: "none", padding: "4px 0", textAlign: "right" }} value={l.qte}
                      onChange={(e) => majLigne(idx, { qte: e.target.value })} />
                  ) : l.qte}
                </td>
                <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono }}>
                  {editable ? (
                    <input type="number" style={{ ...inputStyle, border: "none", padding: "4px 0", textAlign: "right", fontFamily: STYLE.fontMono }} value={l.prix}
                      onChange={(e) => majLigne(idx, { prix: e.target.value })} />
                  ) : formatMontant(l.prix, settings.devise)}
                </td>
                <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono, fontWeight: 600 }}>
                  {formatMontant((Number(l.qte) || 0) * (Number(l.prix) || 0), settings.devise)}
                </td>
                {editable && (
                  <td style={{ textAlign: "center" }}>
                    <button onClick={() => supprimerLigne(idx)} style={{ ...iconBtnStyle, color: "#9A2F2F" }}><Trash2 size={14} /></button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {editable && (
          <div className="no-print" style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
            <Btn variant="ghost" icon={Plus} onClick={() => ajouterLigne(null)}>Ligne libre</Btn>
            {catalogue.length > 0 && (
              <select
                style={{ ...inputStyle, width: 260 }}
                value=""
                onChange={(e) => {
                  const item = catalogue.find((c) => c.id === e.target.value);
                  if (item) ajouterLigne(item);
                }}
              >
                <option value="">+ Ajouter depuis le catalogue…</option>
                {catalogue.map((c) => <option key={c.id} value={c.id}>{c.nom} — {formatMontant(c.prix, settings.devise)}</option>)}
              </select>
            )}
          </div>
        )}

        {f.lignes.length === 0 && !editable && (
          <EmptyState text="Aucune ligne sur ce document." />
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
          <div style={{ width: 280 }}>
            <TotalRow label="Sous-total HT" value={formatMontant(totaux.ht, settings.devise)} />
            {editable ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", fontSize: 13.5 }}>
                <span style={{ color: STYLE.inkSoft }}>Remise (%)</span>
                <input type="number" style={{ ...inputStyle, width: 70, textAlign: "right", padding: "5px 8px" }} value={f.remise}
                  onChange={(e) => setF({ ...f, remise: e.target.value })} />
              </div>
            ) : (
              Number(f.remise) > 0 && <TotalRow label={`Remise (${f.remise}%)`} value={`- ${formatMontant(totaux.remise, settings.devise)}`} />
            )}
            {editable ? (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "6px 0", fontSize: 13.5 }}>
                <span style={{ color: STYLE.inkSoft }}>TVA (%)</span>
                <input type="number" style={{ ...inputStyle, width: 70, textAlign: "right", padding: "5px 8px" }} value={f.tauxTva}
                  onChange={(e) => setF({ ...f, tauxTva: e.target.value })} />
              </div>
            ) : (
              <TotalRow label={`TVA (${f.tauxTva}%)`} value={formatMontant(totaux.tva, settings.devise)} />
            )}
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: `2px solid ${STYLE.ink}`, marginTop: 6, paddingTop: 8 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Total TTC</span>
              <span style={{ fontWeight: 700, fontSize: 18, fontFamily: STYLE.fontMono, color: STYLE.accent }}>
                {formatMontant(totaux.ttc, settings.devise)}
              </span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 28 }}>
          {editable ? (
            <Field label="Notes / conditions de paiement">
              <textarea style={{ ...inputStyle, minHeight: 60 }} value={f.notes}
                onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Ex : Paiement à 50% à la commande, solde à la livraison." />
            </Field>
          ) : f.notes ? (
            <div style={{ fontSize: 12.5, color: STYLE.inkSoft, borderTop: `1px solid ${STYLE.line}`, paddingTop: 12 }}>
              {f.notes}
            </div>
          ) : null}
        </div>

        {(settings.rccm || settings.nif) && (
          <div style={{ fontSize: 11, color: STYLE.inkSoft, marginTop: 24, borderTop: `1px solid ${STYLE.line}`, paddingTop: 10 }}>
            {settings.rccm && <>RCCM : {settings.rccm}  </>}
            {settings.nif && <>NIF : {settings.nif}</>}
          </div>
        )}
      </div>
    </div>
  );
}

function TotalRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13.5 }}>
      <span style={{ color: STYLE.inkSoft }}>{label}</span>
      <span style={{ fontFamily: STYLE.fontMono }}>{value}</span>
    </div>
  );
}

function StatutSelect({ f, onChangeStatut }) {
  return (
    <select
      value={f.statut}
      onChange={(e) => onChangeStatut(f.id, e.target.value)}
      style={{ ...inputStyle, width: "auto", fontWeight: 600 }}
    >
      {Object.entries(STATUTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
    </select>
  );
}

function CropMarks() {
  const s = 14;
  const style = (top, left, rt, rl) => ({
    position: "absolute", top, left, width: s, height: s,
    borderTop: rt ? `1.5px solid ${STYLE.line}` : "none",
    borderBottom: !rt ? `1.5px solid ${STYLE.line}` : "none",
    borderLeft: rl ? `1.5px solid ${STYLE.line}` : "none",
    borderRight: !rl ? `1.5px solid ${STYLE.line}` : "none",
  });
  return (
    <div className="no-print" aria-hidden="true">
      <div style={style(6, 6, true, true)} />
      <div style={style(6, "calc(100% - 20px)", true, false)} />
      <div style={style("calc(100% - 20px)", 6, false, true)} />
      <div style={style("calc(100% - 20px)", "calc(100% - 20px)", false, false)} />
    </div>
  );
}

/* ---------- charges ---------- */

function ChargesVue({ charges, setCharges, settings, notify }) {
  const [edition, setEdition] = useState(null);
  const [filtreCat, setFiltreCat] = useState("Toutes");

  const items = charges
    .filter((c) => filtreCat === "Toutes" || c.categorie === filtreCat)
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const total = items.reduce((s, c) => s + (Number(c.montant) || 0), 0);

  const sauver = (charge) => {
    if (charge.id) {
      setCharges((prev) => prev.map((c) => (c.id === charge.id ? charge : c)));
      notify("Charge mise à jour");
    } else {
      setCharges((prev) => [{ ...charge, id: uid() }, ...prev]);
      notify("Charge enregistrée");
    }
    setEdition(null);
  };
  const supprimer = (id) => {
    setCharges((prev) => prev.filter((c) => c.id !== id));
    notify("Charge supprimée");
  };

  return (
    <div>
      <PageHeader
        eyebrow="Sorties d'argent"
        title="Charges"
        subtitle="Fournitures, atelier, salaires, loyer, transport… tout ce que l'entreprise dépense"
        action={<Btn variant="accent" icon={Plus} onClick={() => setEdition({ date: todayISO() })}>Ajouter une charge</Btn>}
      />
      <div style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}>
        {["Toutes", ...CATEGORIES_CHARGES].map((c) => (
          <button
            key={c}
            onClick={() => setFiltreCat(c)}
            style={{
              padding: "7px 14px", borderRadius: 20, fontSize: 13, fontWeight: 600, cursor: "pointer",
              border: `1px solid ${filtreCat === c ? STYLE.ink : STYLE.line}`,
              background: filtreCat === c ? STYLE.ink : "#fff",
              color: filtreCat === c ? "#fff" : STYLE.inkSoft,
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <Card>
        {items.length === 0 ? (
          <EmptyState text="Aucune charge enregistrée dans cette catégorie." />
        ) : (
          <>
            <table>
              <thead>
                <tr style={rowHeadStyle}>
                  <th style={thStyle}>Date</th>
                  <th style={thStyle}>Libellé</th>
                  <th style={thStyle}>Catégorie</th>
                  <th style={thStyle}>Paiement</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Montant</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} style={rowStyle}>
                    <td style={tdStyle}>{formatDate(c.date)}</td>
                    <td style={{ ...tdStyle, fontWeight: 600 }}>{c.libelle}</td>
                    <td style={tdStyle}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: STYLE.accent }}>{c.categorie}</span>
                    </td>
                    <td style={tdStyle}>{c.modePaiement || "—"}</td>
                    <td style={{ ...tdStyle, textAlign: "right", fontFamily: STYLE.fontMono }}>
                      {formatMontant(c.montant, settings.devise)}
                    </td>
                    <td style={{ ...tdStyle, textAlign: "right" }}>
                      <button onClick={() => setEdition(c)} style={iconBtnStyle}><Pencil size={15} /></button>
                      <button onClick={() => supprimer(c.id)} style={{ ...iconBtnStyle, color: "#9A2F2F" }}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14, paddingTop: 14, borderTop: `2px solid ${STYLE.ink}` }}>
              <span style={{ fontWeight: 700, marginRight: 10 }}>Total affiché</span>
              <span style={{ fontWeight: 700, fontFamily: STYLE.fontMono, color: "#9A2F2F" }}>
                {formatMontant(total, settings.devise)}
              </span>
            </div>
          </>
        )}
      </Card>
      {edition !== null && (
        <Modal titre={edition.id ? "Modifier la charge" : "Ajouter une charge"} onClose={() => setEdition(null)}>
          <FormCharge charge={edition} onSave={sauver} onCancel={() => setEdition(null)} />
        </Modal>
      )}
    </div>
  );
}

function FormCharge({ charge, onSave, onCancel }) {
  const [date, setDate] = useState(charge.date || todayISO());
  const [libelle, setLibelle] = useState(charge.libelle || "");
  const [categorie, setCategorie] = useState(charge.categorie || CATEGORIES_CHARGES[0]);
  const [montant, setMontant] = useState(charge.montant || "");
  const [modePaiement, setModePaiement] = useState(charge.modePaiement || MODES_PAIEMENT[0]);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (libelle.trim()) onSave({ ...charge, date, libelle, categorie, montant: Number(montant) || 0, modePaiement });
      }}
      style={{ display: "flex", flexDirection: "column", gap: 14 }}
    >
      <Field label="Libellé">
        <input autoFocus style={inputStyle} value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder="Ex : Achat vinyle, essence camion, salaire imprimeur…" required />
      </Field>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Field label="Date">
          <input type="date" style={inputStyle} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Montant">
          <input type="number" min="0" style={inputStyle} value={montant} onChange={(e) => setMontant(e.target.value)} placeholder="0" required />
        </Field>
      </div>
      <Field label="Catégorie">
        <select style={inputStyle} value={categorie} onChange={(e) => setCategorie(e.target.value)}>
          {CATEGORIES_CHARGES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="Mode de paiement">
        <select style={inputStyle} value={modePaiement} onChange={(e) => setModePaiement(e.target.value)}>
          {MODES_PAIEMENT.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
      </Field>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 6 }}>
        <Btn variant="ghost" onClick={onCancel}>Annuler</Btn>
        <Btn variant="accent" type="submit">Enregistrer</Btn>
      </div>
    </form>
  );
}

/* ---------- bilan ---------- */

function debutMoisISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function BilanVue({ factures, charges, settings }) {
  const [debut, setDebut] = useState(debutMoisISO());
  const [fin, setFin] = useState(todayISO());

  const dansPeriode = (dateStr) => dateStr && dateStr >= debut && dateStr <= fin;

  const facturesPayees = factures.filter((f) => f.statut === "payee" && dansPeriode(f.date));
  const facturesEnAttente = factures.filter((f) => f.statut === "envoyee" && dansPeriode(f.date));
  const chargesPeriode = charges.filter((c) => dansPeriode(c.date));

  const revenus = facturesPayees.reduce((s, f) => s + calculerTotal(f).ttc, 0);
  const enAttente = facturesEnAttente.reduce((s, f) => s + calculerTotal(f).ttc, 0);
  const totalCharges = chargesPeriode.reduce((s, c) => s + (Number(c.montant) || 0), 0);
  const resultat = revenus - totalCharges;

  const chargesParCategorie = CATEGORIES_CHARGES
    .map((cat) => ({
      cat,
      montant: chargesPeriode.filter((c) => c.categorie === cat).reduce((s, c) => s + (Number(c.montant) || 0), 0),
    }))
    .filter((x) => x.montant > 0)
    .sort((a, b) => b.montant - a.montant);

  const maxCat = Math.max(1, ...chargesParCategorie.map((x) => x.montant));

  return (
    <div>
      <PageHeader
        eyebrow="Résultat financier"
        title="Bilan"
        subtitle="Recettes encaissées comparées aux charges, sur la période choisie"
      />
      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-end", flexWrap: "wrap" }}>
          <Field label="Du">
            <input type="date" style={inputStyle} value={debut} onChange={(e) => setDebut(e.target.value)} />
          </Field>
          <Field label="Au">
            <input type="date" style={inputStyle} value={fin} onChange={(e) => setFin(e.target.value)} />
          </Field>
        </div>
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 20 }}>
        <StatCard label="Recettes encaissées" value={formatMontant(revenus, settings.devise)} accent />
        <StatCard label="Total des charges" value={formatMontant(totalCharges, settings.devise)} />
        <Card style={{ borderTop: `3px solid ${resultat >= 0 ? "#1F7A4D" : "#9A2F2F"}` }}>
          <div style={{ fontSize: 12.5, color: STYLE.inkSoft, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4, display: "flex", alignItems: "center", gap: 6 }}>
            {resultat >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} Résultat net
          </div>
          <div style={{
            fontFamily: STYLE.fontDisplay, fontSize: 32, fontWeight: 700, marginTop: 8,
            color: resultat >= 0 ? "#1F7A4D" : "#9A2F2F",
          }}>
            {resultat >= 0 ? "+ " : "- "}{formatMontant(Math.abs(resultat), settings.devise)}
          </div>
        </Card>
      </div>

      {enAttente > 0 && (
        <div style={{
          display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, color: "#B2540A",
          background: "#FFE9D9", padding: "10px 14px", borderRadius: 6, marginBottom: 20,
        }}>
          <AlertCircle size={16} />
          {formatMontant(enAttente, settings.devise)} de factures envoyées sont encore en attente de paiement sur cette période.
        </div>
      )}

      <Card>
        <div style={{ fontFamily: STYLE.fontDisplay, fontSize: 20, fontWeight: 600, marginBottom: 16 }}>
          Charges par catégorie
        </div>
        {chargesParCategorie.length === 0 ? (
          <EmptyState text="Aucune charge sur cette période." />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {chargesParCategorie.map((x) => (
              <div key={x.cat}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginBottom: 4 }}>
                  <span>{x.cat}</span>
                  <span style={{ fontFamily: STYLE.fontMono, fontWeight: 600 }}>{formatMontant(x.montant, settings.devise)}</span>
                </div>
                <div style={{ height: 7, background: STYLE.paper, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${(x.montant / maxCat) * 100}%`, background: STYLE.accent, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

/* ---------- paramètres ---------- */

function ParametresVue({ settings, setSettings, notify }) {
  const [s, setS] = useState(settings);
  useEffect(() => setS(settings), [settings]);

  return (
    <div>
      <PageHeader eyebrow="Configuration" title="Paramètres" subtitle="Informations utilisées sur les devis et factures" />
      <Card style={{ maxWidth: 620 }}>
        <form
          onSubmit={(e) => { e.preventDefault(); setSettings(s); notify("Paramètres enregistrés"); }}
          style={{ display: "flex", flexDirection: "column", gap: 14 }}
        >
          <Field label="Nom de l'entreprise">
            <input style={inputStyle} value={s.nom} onChange={(e) => setS({ ...s, nom: e.target.value })} />
          </Field>
          <Field label="Slogan / activité">
            <input style={inputStyle} value={s.slogan} onChange={(e) => setS({ ...s, slogan: e.target.value })} />
          </Field>
          <Field label="Adresse">
            <input style={inputStyle} value={s.adresse} onChange={(e) => setS({ ...s, adresse: e.target.value })} />
          </Field>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Téléphone">
              <input style={inputStyle} value={s.telephone} onChange={(e) => setS({ ...s, telephone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input style={inputStyle} value={s.email} onChange={(e) => setS({ ...s, email: e.target.value })} />
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="RCCM">
              <input style={inputStyle} value={s.rccm} onChange={(e) => setS({ ...s, rccm: e.target.value })} />
            </Field>
            <Field label="NIF">
              <input style={inputStyle} value={s.nif} onChange={(e) => setS({ ...s, nif: e.target.value })} />
            </Field>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="Devise">
              <input style={inputStyle} value={s.devise} onChange={(e) => setS({ ...s, devise: e.target.value })} />
            </Field>
            <Field label="Taux de TVA par défaut (%)">
              <input type="number" style={inputStyle} value={s.tauxTva} onChange={(e) => setS({ ...s, tauxTva: Number(e.target.value) || 0 })} />
            </Field>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 6 }}>
            <Btn variant="accent" type="submit">Enregistrer les paramètres</Btn>
          </div>
        </form>
      </Card>
    </div>
  );
}
