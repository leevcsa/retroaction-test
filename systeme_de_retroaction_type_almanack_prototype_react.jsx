import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Copy, Sparkles, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// -----------------------------
// Utilitaires
// -----------------------------
const uid = () => Math.random().toString(36).slice(2, 10);

// Sous-critères Jugement critique
const JUGEMENT_CRITIQUE = [
  { label: "Jugement critique", niveaux: { A: "Pose un jugement rigoureux, personnel et nuancé.", B: "Pose un jugement pertinent et justifié.", C: "Pose un jugement acceptable, parfois général.", D: "Pose un jugement faible ou peu justifié." }},
  { label: "Utilisation de critères", niveaux: { A: "Utilise des critères explicites liés au contenu, organisation, procédés d’écriture.", B: "Utilise des critères d’analyse explicites.", C: "Utilise des critères parfois implicites, généraux ou partiels.", D: "Sans critères clairs ou appropriés." }},
  { label: "Justification", niveaux: { A: "Justifie ses opinions, émotions ou réactions de manière claire et convaincante.", B: "Justifie son opinion par des éléments textuels précis.", C: "Justification demeure générale ou intuitive.", D: "Sans référence précise au texte ou justification erronée." }},
  { label: "Développement", niveaux: { A: "Développe de façon nuancée en se basant sur les idées et valeurs véhiculées.", B: "Développe adéquatement son jugement en se basant sur le texte.", C: "Développement peu élaboré ou imprécis.", D: "Sans considération pour le texte, valeurs ou procédés d’écriture." }},
];

// Sous-critères Appréciation
const APPRECIATION = [
  { label: "Appréciation personnelle", niveaux: { A: "Nuancée, bien argumentée, appuyée par des éléments du texte.", B: "Pertinente et justifiée, avec quelques références au texte.", C: "Présente mais générale, peu développée.", D: "Vague, peu ou pas justifiée, sans lien clair." }},
  { label: "Lien avec l’œuvre", niveaux: { A: "Établit des liens riches avec les idées et valeurs de l’œuvre.", B: "Fait des liens adéquats avec l’œuvre.", C: "Fait des liens limités ou partiels.", D: "Sans lien ou avec des liens hors propos." }},
];

// Banque d'énoncés spécifiques par grille et niveau
const COMMENT_BANK = {
  jugement: {
    A: ["Excellent jugement nuancé et rigoureux.", "Tes critères sont clairs et bien utilisés."],
    B: ["Ton jugement est pertinent et appuyé sur des critères solides.", "Tu justifies bien ton opinion avec le texte."],
    C: ["Ton jugement est présent mais reste trop général.", "Tu pourrais préciser davantage tes critères."],
    D: ["Ton jugement demeure faible ou peu justifié.", "Tu dois appuyer davantage tes propos avec des références précises."],
    forces: ["Tes jugements sont appuyés par des preuves solides.", "Tu as montré une belle capacité à nuancer ton opinion."],
    pistes: ["Clarifie davantage les critères que tu utilises.", "Développe plus tes idées pour renforcer ton jugement."],
  },
  appreciation: {
    A: ["Ton appréciation est nuancée et appuyée par des exemples précis.", "Excellents liens entre ton opinion et l’œuvre."],
    B: ["Appréciation pertinente et justifiée.", "Quelques bons liens avec l’œuvre."],
    C: ["Appréciation présente mais trop générale.", "Tu pourrais développer davantage tes idées."],
    D: ["Appréciation vague ou peu justifiée.", "Tes liens avec l’œuvre ne sont pas clairs."],
    forces: ["Ton appréciation est sincère et bien expliquée.", "Tu relies bien tes impressions aux éléments de l'œuvre."],
    pistes: ["Ajoute plus de détails pour appuyer ton appréciation.", "Évite de rester trop général dans tes commentaires."],
  },
  metacog: [
    "Qu'est-ce qui t'a aidé à justifier ton jugement?",
    "Dans quel passage du texte as-tu trouvé le plus de soutien à ton opinion?",
    "Comment pourrais-tu nuancer davantage ton appréciation la prochaine fois?",
  ],
};

const tones = [
  { id: "positif", label: "Chaleureux & positif" },
  { id: "neutre", label: "Clair & neutre" },
  { id: "direct", label: "Direct & concis" },
];

function buildFeedback({ eleve, matiere, objectif, criteres, ton, consignes }) {
  const starters = {
    fr: {
      positif: [`Bravo ${eleve}, tu as fait de beaux progrès en ${matiere}.`],
      neutre: [`${eleve}, voici une rétroaction sur ton travail en ${matiere}.`],
      direct: [`${eleve}, voici ce qui est réussi et ce qui reste à améliorer.`],
    },
  };
  const toneSet = starters.fr[ton] || starters.fr.neutre;
  const lines = criteres.map((c) => `• ${c.label} (${c.niveau}): ${c.commentaire}`);
  const goalLine = objectif ? `Objectif ciblé: ${objectif}.` : "";
  const guideLine = consignes ? `Consignes de l'enseignant.e: ${consignes}` : "";
  const body = [toneSet[0], goalLine, guideLine, "\nCritères:", ...lines].filter(Boolean).join("\n");
  return body;
}

// Convertir niveau A-D en valeur numérique pour le graphique
const niveauToValue = (niveau) => {
  switch (niveau) {
    case "A": return 4;
    case "B": return 3;
    case "C": return 2;
    case "D": return 1;
    default: return 0;
  }
};

// -----------------------------
// Composant principal
// -----------------------------
export default function AlmanackLikeFeedback() {
  const [eleve, setEleve] = useState("");
  const [matiere, setMatiere] = useState("");
  const [objectif, setObjectif] = useState("");
  const [consignes, setConsignes] = useState("");
  const [ton, setTon] = useState("positif");
  const [criteres, setCriteres] = useState([]);
  const [sortie, setSortie] = useState("");
  const [grilleActive, setGrilleActive] = useState("jugement");
  const [portfolio, setPortfolio] = useState({});
  const [selectedEleve, setSelectedEleve] = useState(null);

  const regenerate = () => {
    const txt = buildFeedback({ eleve, matiere, objectif, criteres, ton, consignes });
    setSortie(txt);
  };

  const saveToPortfolio = () => {
    if (!eleve) return;
    const criteresValues = criteres.map((c) => ({ label: c.label, niveau: c.niveau, valeur: niveauToValue(c.niveau) }));
    setPortfolio((prev) => {
      const entries = prev[eleve] || [];
      return {
        ...prev,
        [eleve]: [...entries, { date: new Date().toLocaleDateString(), texte: sortie, criteres: criteresValues }],
      };
    });
    setSortie("");
  };

  useEffect(() => {
    regenerate();
  }, [eleve, matiere, objectif, criteres, ton]);

  const loadGrille = (grille, titre) => {
    setCriteres(
      grille.map((g) => ({ id: uid(), label: g.label, niveau: "C", commentaire: g.niveaux["C"], niveaux: g.niveaux }))
    );
    setGrilleActive(titre.toLowerCase().includes("appr") ? "appreciation" : "jugement");
  };

  const updateCrit = (id, patch) => setCriteres((cs) => cs.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const handleNiveauChange = (id, niveau) => setCriteres((cs) => cs.map((c) => (c.id === id ? { ...c, niveau, commentaire: c.niveaux[niveau] } : c)));
  const removeCritere = (id) => setCriteres((cs) => cs.filter((c) => c.id !== id));
  const copyText = async () => { await navigator.clipboard.writeText(sortie); };
  const bank = COMMENT_BANK[grilleActive] || COMMENT_BANK.jugement;

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 to-white p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <motion.h1 initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-3xl font-semibold tracking-tight">
          Système de rétroaction (style Almanack)
        </motion.h1>

        {/* Paramètres */}
        <Card className="shadow-sm">
          <CardHeader><CardTitle>Paramètres</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div><Label>Nom de l'élève</Label><Input placeholder="Ex.: Alex Dubois" value={eleve} onChange={(e) => setEleve(e.target.value)} /></div>
              <div><Label>Matière</Label><Input placeholder="Ex.: Français" value={matiere} onChange={(e) => setMatiere(e.target.value)} /></div>
              <div><Label>Ton</Label><Select value={ton} onValueChange={setTon}><SelectTrigger><SelectValue placeholder="Choisir le ton" /></SelectTrigger><SelectContent>{tones.map((t) => (<SelectItem key={t.id} value={t.id}>{t.label}</SelectItem>))}</SelectContent></Select></div>
            </div>
            <div className="md:col-span-2"><Label>Objectif de l'élève (optionnel)</Label><Input placeholder="Ex.: Justifier mes idées avec des preuves" value={objectif} onChange={(e) => setObjectif(e.target.value)} /></div>
            <div className="flex gap-2"><Button onClick={regenerate} className="w-full" variant="default"><Sparkles className="mr-2 h-4 w-4" /> Générer la rétroaction</Button><Button onClick={saveToPortfolio} className="w-full" variant="secondary">Sauvegarder dans le portfolio</Button></div>
          </CardContent>
        </Card>

        {/* Grille de critères */}
        <Card className="shadow-sm"><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Grille de critères</CardTitle></CardHeader><CardContent className="space-y-3">{criteres.map((c) => (<motion.div key={c.id} className="rounded-2xl border p-3 space-y-2"><div className="flex justify-between items-center"><span className="font-medium">{c.label}</span><Select value={c.niveau} onValueChange={(val) => handleNiveauChange(c.id, val)}><SelectTrigger className="w-[100px]"><SelectValue placeholder="Niveau" /></SelectTrigger><SelectContent>{["A", "B", "C", "D"].map((n) => (<SelectItem key={n} value={n}>{n}</SelectItem>))}</SelectContent></Select></div><Textarea value={c.commentaire} onChange={(e) => updateCrit(c.id, { commentaire: e.target.value })} /><div className="flex justify-end"><Button size="icon" variant="ghost" onClick={() => removeCritere(c.id)}><Trash2 className="h-4 w-4" /></Button></div></motion.div>))}</CardContent></Card>

        {/* Modèles de grilles */}
        <Card className="shadow-sm"><CardHeader><CardTitle>Modèles de grilles</CardTitle></CardHeader><CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3"><Button variant="outline" onClick={() => loadGrille(JUGEMENT_CRITIQUE, "Jugement critique")}>Jugement critique</Button><Button variant="outline" onClick={() => loadGrille(APPRECIATION, "Appréciation")}>Appréciation</Button></CardContent></Card>

        {/* Banque d'énoncés */}
        <Card className="shadow-sm"><CardHeader><CardTitle>Banque d'énoncés</CardTitle></CardHeader><CardContent><Tabs defaultValue="forces"><TabsList className="grid w-full grid-cols-6"><TabsTrigger value="forces">Forces</TabsTrigger><TabsTrigger value="pistes">Pistes</TabsTrigger>{grilleActive && ["A", "B", "C", "D"].map((niv) => (<TabsTrigger key={niv} value={niv}>Niveau {niv}</TabsTrigger>))}</TabsList><TabsContent value="forces" className="space-y-2">{(bank.forces || []).map((s) => (<Badge key={s} variant="outline" className="cursor-pointer" onClick={() => setSortie((p) => p + (p.endsWith("\n") ? "" : "\n") + "• " + s)}>{s}</Badge>))}</TabsContent><TabsContent value="pistes" className="space-y-2">{(bank.pistes || []).map((s) => (<Badge key={s} variant="outline" className="cursor-pointer" onClick={() => setSortie((p) => p + (p.endsWith("\n") ? "" : "\n") + "• " + s)}>{s}</Badge>))}</TabsContent>{["A", "B", "C", "D"].map((niv) => (<TabsContent key={niv} value={niv} className="space-y-2">{(bank[niv] || []).map((s) => (<Badge key={s} variant="outline" className="cursor-pointer" onClick={() => setSortie((p) => p + (p.endsWith("\n") ? "" : "\n") + "• " + s)}>{s}</Badge>))}</TabsContent>))}<TabsContent value="metacog" className="space-y-2">{COMMENT_BANK.metacog.map((s) => (<Badge key={s} variant="outline" className="cursor-pointer" onClick={() => setSortie((p) => p + (p.endsWith("\n") ? "" : "\n") + "• " + s)}>{s}</Badge>))}</TabsContent></Tabs></CardContent></Card>

        {/* Portfolio */}
        <Card className="shadow-sm">
          <CardHeader><CardTitle>Portfolio des élèves</CardTitle></CardHeader>
          <CardContent>
            {Object.keys(portfolio).length === 0 && <p className="text-sm text-slate-500">Aucune rétroaction sauvegardée pour le moment.</p>}
            <div className="space-y-4">
              {Object.entries(portfolio).map(([nom, entries]) => (
                <div key={nom} className="border rounded-xl p-3">
                  <div className="flex justify-between items-center mb-2">
                    <h3 className="font-semibold">{nom}</h3>
                    <Button size="sm" variant="outline" onClick={() => setSelectedEleve(selectedEleve === nom ? null : nom)}>
                      {selectedEleve === nom ? "Fermer" : "Voir progression"}
                    </Button>
                  </div>
                  {selectedEleve === nom && (
                    <div className="space-y-4">
                      {/* Graphiques de progression par critère */}
                      {entries && entries.length > 0 ? (
                        <div className="grid grid
