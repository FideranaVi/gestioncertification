const {
  sequelize,
  Quiz: QuizModel,
  Question: QuestionModel,
  Reponse: ReponseModel,
  Formation: FormationModel,
  Module: ModuleModel,
  Utilisateur: UtilisateurModel,
} = require("../models");

const VERSION = "Learning Pro AI v11.2";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";
const LANGUES = { fr:"français", en:"anglais", mg:"malgache", es:"espagnol", pt:"portugais", de:"allemand" };
const POINTS_PAR_DIFFICULTE = { facile:1, moyen:2, difficile:3 };

const sansAccent = (v) => String(v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const normaliserTexte = (v) => sansAccent(v)
  .replace(/reuissite|reusite|reussit/g,"reussite")
  .replace(/durree|durrer/g,"duree")
  .replace(/learning[\s\-_]*pro/g,"learning pro");

/* ================= CRÉATRICE ================= */
const CREATRICE = {
  nomPublic:"Viridiana", age:19,
  ecole:"ENI Fianarantsoa — École Nationale d'Informatique",
  diplome:"Licence en Informatique Générale",
  role:"Développeuse Full-Stack & créatrice de Learning Pro",
  competences:"JavaScript, Node.js, Express, Next.js, React, MySQL, PostgreSQL, HTML, CSS, Sequelize, API REST, Git / GitHub, déploiement Render / Clever Cloud, PHP, Laravel, C++, C#, C, Python, Java, et d'autres frameworks",
  mobile:"applications mobiles / Android en Java",
  projetLaravel:"L'année dernière, elle a déjà réalisé un projet complet avec Laravel.",
};
const reponseCreatrice = (langue="fr") => {
  const c = CREATRICE;
  const textes = {
    fr:`Learning Pro a été créée par ${c.nomPublic} 👩💻\n\nC'est une développeuse Full-Stack experte et très douée. Elle maîtrise : ${c.competences}.\n\nElle peut aussi créer des ${c.mobile} 📱\n\n${c.projetLaravel} 💪\n\nElle a conçu Learning Pro toute seule : formations, modules, quiz, évaluations, certificats, tableau de bord formateur / apprenant / admin, et même moi, son assistant IA. Bref, une vraie experte 😎`,
    en:`Learning Pro was created by ${c.nomPublic} 👩💻\n\nShe is an expert Full-Stack developer. She masters: ${c.competences}.\n\nShe can also build mobile / Android apps in Java 📱\n\nLast year, she already completed a full project with Laravel 💪\n\nShe built Learning Pro all by herself: formations, modules, quizzes, evaluations, certificates, dashboards, and even me, her AI assistant 😎`,
    mg:`Learning Pro dia noforonin'i ${c.nomPublic} 👩💻\n\nDéveloppeuse Full-Stack experte sy mahay be izy. Mahafehy izy : ${c.competences}.\n\nAfaka mamorona application mobile / Android amin'ny Java koa izy 📱\n\nTamin'ny taona lasa, efa nahavita tetikasa feno tamin'ny Laravel izy 💪`,
    es:`Learning Pro fue creada por ${c.nomPublic} 👩💻\n\nEs una desarrolladora Full-Stack experta. Domina: ${c.competences}.`,
    pt:`O Learning Pro foi criado por ${c.nomPublic} 👩💻\n\nÉ uma desenvolvedora Full-Stack especialista. Domina: ${c.competences}.`,
    de:`Learning Pro wurde von ${c.nomPublic} erstellt 👩💻\n\nSie ist eine Full-Stack-Entwicklerin. Sie beherrscht: ${c.competences}.`,
  };
  return textes[langue] || textes.fr;
};
const detecterQuestionCreatrice = (message="") => {
  const t = normaliserTexte(message);
  const demandeCreation = /(cree|creer|genere|generer|fais|faire|ajoute|ajouter|modifie|modifier|supprime|supprimer)/.test(t)
    && /(formation|module|quiz|question|cours|seuil|duree|taux)/.test(t);
  if (demandeCreation) return false;
  return [
    /qui (a|est).{0,25}(cree|concu|developpe|fonde|invent).{0,30}(learning pro|plateforme|site|application|app)/,
    /(qui est|c est qui|who is|quien es|quem e|wer ist|iza).{0,25}(creatrice|createur|creator|fondatrice|fondateur|auteur|author|founder)/,
    /(creatrice|createur|creator|fondatrice|fondateur|auteur) (de|du|of) (learning pro|la plateforme|ce site|cette application)/,
    /a qui appartient (learning pro|la plateforme|ce site|cette application)/,
    /who (created|made|built|developed).{0,30}(learning pro|this platform|this site|this app)/,
  ].some(r=>r.test(t));
};
const REGLE_CREATRICE = `RÈGLE SUR LA CRÉATRICE : seulement si on te demande explicitement qui a créé Learning Pro, tu réponds : Viridiana, développeuse Full-Stack experte. Jamais son nom complet, jamais son âge, jamais son école, jamais un autre nom. Si on ne te le demande pas, ne parle jamais de la créatrice.`;

/* ================= COMPTE + HISTORIQUE ================= */
const historiqueParFormateur = new Map();
const MAX_HISTORIQUE = 20;
const ajouterHistorique = (id,role,content)=>{ if(!id||!content)return; const l=historiqueParFormateur.get(Number(id))||[]; l.push({role,content:String(content).slice(0,4000),date:new Date().toISOString()}); historiqueParFormateur.set(Number(id),l.slice(-MAX_HISTORIQUE)); };
const getHistorique = (id)=> id ? (historiqueParFormateur.get(Number(id))||[]) : [];
const getIdFormateur = (req)=> req.utilisateur?.idUtilisateur||req.utilisateur?.id||req.user?.idUtilisateur||req.user?.id||req.body?.idFormateur||null;
const getCompteFormateur = async (req)=>{
  const idFormateur=getIdFormateur(req);
  if(!idFormateur||!UtilisateurModel) return {idFormateur:idFormateur||null,nom:"",prenom:"",email:"",role:"formateur"};
  try{ const u=await UtilisateurModel.findByPk(idFormateur);
    if(!u) return {idFormateur,nom:"",prenom:"",email:"",role:"formateur"};
    return {idFormateur:u.idUtilisateur??u.id??idFormateur,nom:u.nom||"",prenom:u.prenom||"",email:u.email||"",role:u.role||"formateur"};
  }catch(_){ return {idFormateur,nom:"",prenom:"",email:"",role:"formateur"}; }
};
const texteCompteFormateur = (c)=> !c?.idFormateur ? "Formateur non identifié."
  : `Tu parles à ${[c.nom,c.prenom].filter(Boolean).join(" ")||`Formateur #${c.idFormateur}`} (idUtilisateur=${c.idFormateur}, email=${c.email||"—"}, rôle=${c.role}). C'est SON compte, SON historique, SES formations.`;
const obtenirHeureMadagascar=()=>{ const d=new Date(Date.now()+3*3600*1000); return `${String(d.getUTCHours()).padStart(2,"0")}:${String(d.getUTCMinutes()).padStart(2,"0")}`; };
const obtenirSalutation=()=>{ const h=Number(obtenirHeureMadagascar().split(":")[0]); return h>=5&&h<12?"Bonjour":h>=12&&h<18?"Bon après-midi":"Bonsoir"; };
const detecterLangue=(texte="")=>{ const t=texte.toLowerCase();
  if(/\b(manao ahoana|salama|azafady|misaotra|inona|ahoana)\b/.test(t))return"mg";
  if(/\b(hello|hi|hey|please|thank you|create|generate|explain|add|remove|delete)\b/.test(t))return"en";
  if(/\b(hola|gracias|crear|generar|explicar)\b/.test(t))return"es";
  if(/\b(ola|obrigado|criar|gerar|explicar)\b/.test(t))return"pt";
  if(/\b(hallo|danke|erstellen|generieren)\b/.test(t))return"de";
  return"fr"; };

/* ================= IA : Groq -> Pollinations -> Gemini ================= */
const extraireJSON=(texte)=>{ if(!texte)return null; if(typeof texte==="object")return texte;
  let s=String(texte).replace(/```json/gi,"").replace(/```/g,"").trim();
  try{return JSON.parse(s);}catch(_){}
  const a=s.indexOf("{"), b=s.indexOf("["); if(a===-1&&b===-1)return null;
  let debut,ouv,fer; if(a!==-1&&(b===-1||a<b)){debut=a;ouv="{";fer="}";}else{debut=b;ouv="[";fer="]";}
  let prof=0,dans=false,ech=false;
  for(let i=debut;i<s.length;i++){ const ch=s[i];
    if(ech){ech=false;continue;} if(ch==="\\"&&dans){ech=true;continue;}
    if(ch==='"'){dans=!dans;continue;} if(dans)continue;
    if(ch===ouv)prof++; if(ch===fer)prof--;
    if(prof===0){ try{return JSON.parse(s.slice(debut,i+1));}catch(_){return null;} } }
  return null; };
const appelerGroq=async(messages,temperature=0.7,options={})=>{ if(!process.env.GROQ_API_KEY)return null;
  try{ const r=await fetch(GROQ_URL,{method:"POST",headers:{Authorization:`Bearer ${process.env.GROQ_API_KEY}`,"Content-Type":"application/json"},
    body:JSON.stringify({model:GROQ_MODEL,messages,temperature,max_tokens:options.maxTokens||7000}),signal:AbortSignal.timeout(options.timeout||60000)});
    if(!r.ok){console.error("Groq:",r.status,await r.text());return null;}
    const d=await r.json(); return d.choices?.[0]?.message?.content||null;
  }catch(e){console.error("Erreur Groq:",e.message);return null;} };
const appelerPollinations=async(messages,options={})=>{ try{
    const prompt=messages.map(m=>`${m.role}: ${m.content}`).join("\n\n");
    const r=await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`,{signal:AbortSignal.timeout(options.timeout||60000)});
    return r.ok?await r.text():null; }catch(e){console.error("Erreur Pollinations:",e.message);return null;} };
const appelerGemini=async(messages,options={})=>{ const cle=process.env.GEMINI_API_KEY; if(!cle)return null;
  try{ const system=messages.find(m=>m.role==="system")?.content||"";
    const contents=messages.filter(m=>m.role!=="system").map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cle}`,
      {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents,generationConfig:{temperature:0.7,maxOutputTokens:options.maxTokens||7000}}),signal:AbortSignal.timeout(options.timeout||60000)});
    if(!r.ok){console.error("Gemini:",r.status,await r.text());return null;}
    const d=await r.json(); return d.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("")||null;
  }catch(e){console.error("Erreur Gemini:",e.message);return null;} };
const appelerIA=async(messages,temperature=0.7,options={})=>{
  const g=await appelerGroq(messages,temperature,options); if(g)return{texte:g,fournisseur:"Groq"};
  const p=await appelerPollinations(messages,options); if(p)return{texte:p,fournisseur:"Pollinations"};
  const ge=await appelerGemini(messages,options); if(ge)return{texte:ge,fournisseur:"Gemini"};
  throw new Error("Aucun fournisseur IA disponible. Vérifiez GROQ_API_KEY et GEMINI_API_KEY."); };
const demanderJSON=async(system,prompt,temperature=0.7,options={})=>{
  const r=await appelerIA([{role:"system",content:system},{role:"user",content:prompt}],temperature,options);
  const json=extraireJSON(r.texte);
  if(!json)throw new Error("L'IA n'a pas retourné un JSON valide.");
  return { data: json, fournisseur: r.fournisseur };
};

/* ================= DÉTECTIONS ================= */
const normaliserDifficulte=(d)=>{ const t=sansAccent(d); if(/facile|easy|debutant|simple/.test(t))return"facile"; if(/difficile|hard|avance|expert|complexe/.test(t))return"difficile"; return"moyen"; };
const detecterDifficulte=(m="")=>{ const t=sansAccent(m); if(/\b(facile|easy|debutant)\b/.test(t))return"facile"; if(/\b(difficile|hard|avance|expert)\b/.test(t))return"difficile"; if(/\b(moyen|moyenne|intermediaire|medium)\b/.test(t))return"moyen"; return"mixte"; };
const detecterNombreQuestions=(m="",defaut=10)=>{ const x=String(m).match(/(\d{1,2})\s*questions?/i); const n=x?Number(x[1]):defaut; return Math.min(Math.max(n||defaut,3),30); };
const detecterNombreModules=(m="",defaut=3)=>{ const x=sansAccent(m).match(/(\d{1,2})\s*modules?/); return x?Math.min(Math.max(Number(x[1]),1),10):defaut; };
const detecterModeModificationQuiz=(m="")=>{ const t=normaliserTexte(m);
  if(/(ajout|rajout|\badd\b)/.test(t))return"ajouter";
  if(/(supprim|enlev|retir|effac|\bdelete\b|\bremove\b)/.test(t))return"supprimer";
  if(/(remplac|refais|refaire|recree|regenere|recommence)/.test(t))return"remplacer";
  return"modifier"; };
const detecterNombreAModifier=(m="")=>{ const t=normaliserTexte(m);
  const x=t.match(/(?:ajout\w*|rajout\w*|supprim\w*|enlev\w*|retir\w*|effac\w*|add|remove|delete)(?:\s+encore|\s+aussi)?\s+(\d{1,2})/)
        || t.match(/(\d{1,2})\s*questions?\s*(?:en plus|de plus|a ajouter|a supprimer)?/);
  return x?Math.min(Math.max(Number(x[1]),1),30):null; };
const extraireSeuilDuree=(m="")=>{ const t=normaliserTexte(m); let seuil=null,duree=null;
  const ms=t.match(/(?:seuil|taux)(?:\s+de\s+reussite)?[^0-9]{0,25}(\d{1,3})\s*%?/)
        || t.match(/(\d{1,3})\s*%\s*(?:de\s+)?reussite/)
        || t.match(/reussite[^0-9]{0,25}(\d{1,3})\s*%?/);
  if(ms)seuil=Number(ms[1]);
  const md=t.match(/duree[^0-9]{0,25}(\d{1,3})/)||t.match(/(\d{1,3})\s*(?:min|minutes?|mn)\b/);
  if(md)duree=Number(md[1]);
  if(seuil!==null&&(seuil<0||seuil>100))seuil=null;
  if(duree!==null&&(duree<1||duree>600))duree=null;
  return{seuil,duree}; };
const demandeUniquementSeuilDuree=(m="")=>{ const t=normaliserTexte(m);
  const params=/seuil|taux|reussite|duree|minutes?|%/.test(t);
  const contenu=/(ajout|supprim|enlev|retir|remplac|refais|regenere)/.test(t);
  return params&&!contenu; };
const champDifficulte=(Model,valeur)=>{ if(!valeur)return{}; const attrs=Model?.rawAttributes||{};
  const cible=valeur==="mixte"?"mixte":normaliserDifficulte(valeur);
  for(const nom of["difficulte","niveauDifficulte","niveau"]){ const col=attrs[nom]; if(!col||col.references)continue;
    if(col.type?.key==="ENUM"){ const vals=col.values||col.type?.values||[];
      const trouve=vals.find(x=>sansAccent(x)===cible)||(cible==="mixte"?vals.find(x=>sansAccent(x)==="moyen"):undefined);
      return trouve?{[nom]:trouve}:{}; }
    if(col.type?.key==="STRING"||col.type?.key==="TEXT")return{[nom]:cible}; }
  return{}; };

/* ================= NORMALISATION ================= */
const normaliserQuestions=(questions=[])=>{ if(!Array.isArray(questions))return[];
  return questions.map((q,index)=>{
    const typeQuestion=q.typeQuestion==="vrai_faux"?"vrai_faux":"choix_multiple";
    let reponses=(Array.isArray(q.reponses)?q.reponses:[]).map(r=>({
      libelle:String(typeof r==="string"?r:r.libelle||r.texte||"").trim(),
      esCorrect:Boolean(typeof r==="object"&&(r.esCorrect??r.estCorrecte??r.correct??r.isCorrect)),
    })).filter(r=>r.libelle);
    if(typeQuestion==="vrai_faux"){ const bonne=reponses.find(r=>r.esCorrect);
      reponses=[{libelle:"Vrai",esCorrect:bonne?/vrai|true/i.test(bonne.libelle):true},
                {libelle:"Faux",esCorrect:bonne?/faux|false/i.test(bonne.libelle):false}];
      if(!reponses.some(r=>r.esCorrect))reponses[0].esCorrect=true;
    }else{
      if(reponses.length<2)reponses=[{libelle:"Réponse A",esCorrect:true},{libelle:"Réponse B",esCorrect:false},{libelle:"Réponse C",esCorrect:false}];
      if(!reponses.some(r=>r.esCorrect))reponses[0].esCorrect=true;
      let trouvee=false; reponses=reponses.map(r=>{ if(r.esCorrect&&!trouvee){trouvee=true;return r;} return{...r,esCorrect:false}; });
    }
    return{typeQuestion,enonce:String(q.enonce||q.question||`Question ${index+1}`).trim(),
      points:Number(q.points)>0?Number(q.points):1,explication:String(q.explication||""),
      difficulte:normaliserDifficulte(q.difficulte),reponses}; }); };
const lireIndexBonneReponse=(q,options)=>{ const brut=q.bonneReponse??q.indexBonneReponse??q.reponseCorrecte;
  if(typeof brut==="number"&&Number.isInteger(brut))return brut;
  if(typeof brut==="string"&&brut.trim()){ const s=brut.trim();
    if(/^[A-Da-d]$/.test(s))return s.toUpperCase().charCodeAt(0)-65;
    if(/^\d+$/.test(s))return Number(s);
    const i=options.findIndex(o=>o.toLowerCase()===s.toLowerCase()); if(i>=0)return i; }
  return 0; };
const normaliserQuizFinModule=(quizFin=[])=>{ let liste=quizFin;
  if(typeof liste==="string"){ try{liste=JSON.parse(liste);}catch{return[];} }
  if(!Array.isArray(liste))return[];
  return liste.map((q,index)=>{ const question=String(q.question||q.enonce||q.texte||`Question ${index+1}`).trim();
    let options=[],bonneReponse=0;
    if(Array.isArray(q.options)){ options=q.options.map(o=>String(typeof o==="string"?o:o.libelle||o.texte||"").trim()).filter(Boolean); bonneReponse=lireIndexBonneReponse(q,options); }
    else if(Array.isArray(q.reponses)){ options=q.reponses.map(r=>String(typeof r==="string"?r:r.libelle||r.texte||"").trim()).filter(Boolean);
      const i=q.reponses.findIndex(r=>typeof r==="object"&&(r.esCorrect??r.estCorrecte??r.correct??r.isCorrect)); bonneReponse=i>=0?i:0; }
    while(options.length<4)options.push(`Option ${options.length+1}`); options=options.slice(0,4);
    if(bonneReponse<0||bonneReponse>3)bonneReponse=0;
    return{question,enonce:question,options,bonneReponse,typeQuestion:q.typeQuestion||"choix_multiple",
      difficulte:normaliserDifficulte(q.difficulte),points:Number(q.points)>0?Number(q.points):1,
      explication:String(q.explication||""),reponses:options.map((libelle,i)=>({libelle,esCorrect:i===bonneReponse}))};
  }).filter(q=>q.question); };
const normaliserBloc=(bloc,index)=>{ const type=["texte","code","exercice","resume"].includes(bloc.type)?bloc.type:"texte";
  const texteCommun=String(bloc.texte||bloc.contenu||bloc.description||bloc.explication||"").trim();
  const base={type,titre:bloc.titre||`Partie ${index+1}`,contenu:bloc.contenu||texteCommun,texte:texteCommun,
    code:String(bloc.code||""),langage:String(bloc.langage||""),consigne:"",codeAvant:String(bloc.codeAvant||""),
    codeApres:String(bloc.codeApres||""),options:[],bonneReponse:"",points:[],prochaineLecon:String(bloc.prochaineLecon||"")};
  if(type==="code")return{...base,titre:bloc.titre||`Exemple de code ${index+1}`,langage:bloc.langage||"javascript",code:bloc.code||bloc.contenu||"",explication:bloc.explication||""};
  if(type==="exercice"){ let options=Array.isArray(bloc.options)?bloc.options.map(o=>String(typeof o==="string"?o:o.libelle||o.texte||"").trim()).filter(Boolean):[];
    if(options.length<2)options=["Option A","Option B"];
    let bonne=String(bloc.bonneReponse??bloc.solution??"").trim();
    if(!options.includes(bonne))bonne=options.find(o=>o.toLowerCase()===bonne.toLowerCase())||options[0];
    return{...base,titre:bloc.titre||`Exercice ${index+1}`,consigne:bloc.consigne||bloc.contenu||"",solution:bloc.solution||"",options,bonneReponse:bonne}; }
  if(type==="resume"){ let points=Array.isArray(bloc.points)?bloc.points.map(p=>String(p).trim()).filter(Boolean):[];
    if(!points.length&&texteCommun)points=[texteCommun];
    return{...base,titre:bloc.titre||"À retenir",points}; }
  return base; };
const genererLienReel=(terme,type="video")=>{ const r=encodeURIComponent(terme||"formation");
  if(type==="video")return`https://www.youtube.com/results?search_query=${r}`;
  if(type==="pdf")return`https://www.google.com/search?q=${r}+filetype%3Apdf`;
  return`https://www.google.com/search?q=${r}`; };
const construireRessources=(module={})=>{ if(!Array.isArray(module.ressources))return[];
  return module.ressources.map(r=>{ const type=["video","pdf","url"].includes(r?.type)?r.type:"url";
    const titre=String(r?.titre||"").trim(); if(!titre)return null;
    return{type,titre:titre.slice(0,100),description:"",url:genererLienReel(String(r?.recherche||titre).trim(),type)}; })
    .filter(Boolean).slice(0,5); };
const normaliserModulePourBDD=(module={},index=1)=>{
  const titreModule=module.titreModule||module.titre||`Module ${index}`;
  const descriptionModule=module.descriptionModule||module.description||"";
  let contenuSource=module.contenu;
  if(typeof contenuSource==="string"){ try{contenuSource=JSON.parse(contenuSource);}catch(_){contenuSource={type:"texte",texte:contenuSource};} }
  if(!contenuSource||typeof contenuSource!=="object")contenuSource={};
  let blocs=(Array.isArray(contenuSource.blocs)?contenuSource.blocs:Array.isArray(module.blocs)?module.blocs:[]).map(normaliserBloc);
  if(blocs.length===0)blocs=[normaliserBloc({type:"texte",titre:"Introduction",texte:contenuSource.texte||descriptionModule||titreModule},0)];
  let quizFin=normaliserQuizFinModule(contenuSource.quizFin||module.quizFin||module.questions||[]);
  if(quizFin.length===0)quizFin=normaliserQuizFinModule([{enonce:`Quel est l'objectif principal du module « ${titreModule} » ?`,difficulte:"facile",
    options:[descriptionModule||"Comprendre les notions abordées","Ignorer les notions abordées","Éviter la pratique","Ne rien apprendre"],bonneReponse:0}]);
  const ressources=construireRessources(module); const ordre=Number(module.ordre||module.ordreModule||index);
  return{titreModule,titre:titreModule,descriptionModule,description:descriptionModule,ordre,ordreModule:ordre,
    contenu:{type:"texte",texte:contenuSource.texte||descriptionModule,blocs,quizFin,quizFinOriginal:normaliserQuestions(quizFin)},
    contenus:ressources.length?ressources:Array.isArray(module.contenus)?module.contenus:[]}; };
const completerContenus=(module)=>{ if(Array.isArray(module.contenus)&&module.contenus.length>0)return{...module};
  const titre=module.titreModule||module.titre||"Cours";
  return{...module,contenus:[
    {type:"video",titre:`Vidéos sur ${titre}`,url:genererLienReel(titre,"video")},
    {type:"pdf",titre:`Documents sur ${titre}`,url:genererLienReel(titre,"pdf")},
    {type:"url",titre:`Ressources sur ${titre}`,url:genererLienReel(titre,"url")}]}; };
const normaliserFormation=(formation={})=>({
  titre:formation.titre||formation.nomFormation||"Nouvelle formation",description:formation.description||"",
  objectifs:Array.isArray(formation.objectifs)?formation.objectifs:[],niveau:formation.niveau||"Débutant",
  duree:formation.duree||"",publie:false,actif:true,
  modules:Array.isArray(formation.modules)?formation.modules.map((m,i)=>completerContenus(normaliserModulePourBDD(m,i+1))):[] });

/* ================= PROMPTS ================= */
const REGLES_CONTENU=`
Règles de contenu (OBLIGATOIRES pour chaque module) :
- Chaque module contient AU MOINS 6 blocs : 1 "texte" (introduction), 1 "texte" (notions clés), 1 "code", 1 "exercice", 1 "texte" (cas pratique), 1 "resume".
- Bloc "code" : vrai code commenté si programmation, sinon formule / commande / modèle, avec "langage".
- Bloc "exercice" : "consigne", "codeAvant", "codeApres", "options" 3 ou 4, "bonneReponse" exactement une option, "solution".
- Bloc "resume" : "points" 3 à 5, "prochaineLecon".
- "ressources" : 3 par module (video, pdf, url) avec "titre" et "recherche". N'invente JAMAIS d'URL.
- "quizFin" : 3 questions, facile / moyen / difficile, 4 options, "bonneReponse" index 0 à 3.
- Structure : Formation -> Modules -> Quiz final -> Certificat. Pas de modèle Leçon.
- Formation TOUJOURS en BROUILLON (publie = false).`;
const SCHEMA_MODULE=`{
  "titreModule":"...","descriptionModule":"...","ordre":1,
  "contenu":{"type":"texte","texte":"résumé du module",
    "blocs":[
      {"type":"texte","titre":"Introduction","texte":"..."},
      {"type":"texte","titre":"...","texte":"..."},
      {"type":"code","titre":"...","langage":"...","code":"...","texte":"explication"},
      {"type":"exercice","titre":"...","consigne":"...","codeAvant":"...","codeApres":"...","options":["...","...","..."],"bonneReponse":"...","solution":"..."},
      {"type":"texte","titre":"Cas pratique","texte":"..."},
      {"type":"resume","titre":"À retenir","points":["...","..."],"prochaineLecon":"..."}],
    "quizFin":[
      {"enonce":"...","difficulte":"facile","options":["...","...","...","..."],"bonneReponse":0,"explication":"..."},
      {"enonce":"...","difficulte":"moyen","options":["...","...","...","..."],"bonneReponse":1,"explication":"..."},
      {"enonce":"...","difficulte":"difficile","options":["...","...","...","..."],"bonneReponse":2,"explication":"..."}]},
  "ressources":[{"type":"video","titre":"...","recherche":"..."},{"type":"pdf","titre":"...","recherche":"..."},{"type":"url","titre":"...","recherche":"..."}]}`;
const systemeFormation=(langue,nbModules)=>`Tu es un ingénieur pédagogique expert de Learning Pro.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide, sans markdown.\nCrée EXACTEMENT ${nbModules} module(s).\n{"titre":"...","description":"...","objectifs":["..."],"niveau":"Débutant","duree":"...","publie":false,"modules":[${SCHEMA_MODULE}]}\n${REGLES_CONTENU}`;
const systemeModule=(langue)=>`Tu es un formateur professionnel de Learning Pro.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide, sans markdown.\n${SCHEMA_MODULE}\n${REGLES_CONTENU}`;
const systemeQuiz=(langue,difficulte="mixte")=>`Tu es un expert en évaluations pédagogiques.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide :\n{"nomQuiz":"...","descriptionQuiz":"...","duree":20,"seuilReussite":70,"difficulte":"${difficulte}","questions":[{"typeQuestion":"choix_multiple","enonce":"...","points":1,"difficulte":"facile","explication":"...","reponses":[{"libelle":"...","esCorrect":true},{"libelle":"...","esCorrect":false},{"libelle":"...","esCorrect":false},{"libelle":"...","esCorrect":false}]}]}\nUne seule bonne réponse. Niveau : ${difficulte==="mixte"?"mixte 40% facile, 40% moyen, 20% difficile":difficulte}.`;
const systemeQuizFinal=(langue,nombre,difficulte)=>`Tu es un expert en évaluations finales et certifications.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide, même structure que le quiz.\nCrée EXACTEMENT ${nombre} questions couvrant TOUS les modules.\nchoix_multiple = 4 réponses, 1 correcte. vrai_faux = max 20%.\nNiveau : ${difficulte}.`;
const systemeModifierQuiz=(langue,mode)=>`Tu MODIFIES un quiz existant, mode = ${mode}.\nRéponds exclusivement en ${langue}.\nRetourne uniquement le JSON complet du quiz modifié.\najouter = garde tout + ajoute. supprimer = garde sauf demandées.\nremplacer = recrée même sujet. modifier = corrige en gardant le sujet.`;
const systemeAjouterQuestions=(langue,nombre,difficulte)=>`Tu génères UNIQUEMENT ${nombre} NOUVELLE(S) question(s) à ajouter à un quiz existant.\nRéponds exclusivement en ${langue}. JSON uniquement : {"questions":[{"typeQuestion":"choix_multiple","enonce":"...","points":1,"difficulte":"moyen","explication":"...","reponses":[{"libelle":"...","esCorrect":true},{"libelle":"...","esCorrect":false},{"libelle":"...","esCorrect":false},{"libelle":"...","esCorrect":false}]}]}\nEXACTEMENT ${nombre} question(s), différentes des anciennes. Niveau : ${difficulte}.`;

/* ================= CONTEXTE FORMATION ================= */
const erreurHttp=(message,status)=>{ const e=new Error(message); e.status=status; return e; };
const numeroFormation=(f)=>f?.numFormation??f?.id;
const chargerContexteFormation=async(numFormation,idFormateur)=>{
  const formation=await FormationModel.findByPk(numFormation);
  if(!formation)throw erreurHttp("Formation introuvable.",404);
  if(formation.idFormateur!=null&&idFormateur&&Number(formation.idFormateur)!==Number(idFormateur))throw erreurHttp("Cette formation ne t'appartient pas.",403);
  const modules=await ModuleModel.findAll({where:{numFormation},order:[["ordre","ASC"]]});
  return{formation,modules}; };
const trouverFormationParNom=async(texte,idFormateur)=>{ const t=sansAccent(texte||"");
  const formations=await FormationModel.findAll({where:idFormateur?{idFormateur}:{}});
  const exacte=formations.find(f=>{ const titre=sansAccent(f.titre||""); return titre&&t.includes(titre); });
  if(exacte)return exacte;
  return formations.find(f=>sansAccent(f.titre||"").split(" ").filter(w=>w.length>=4).some(w=>t.includes(w)))||null; };
const prochainOrdre=(modules=[])=>modules.reduce((max,m)=>Math.max(max,Number(m.ordre)||0),0)+1;
const resumerModulesPourPrompt=(modules=[])=>modules.map((m,i)=>{ let titres=[];
  try{ const c=typeof m.contenu==="string"?JSON.parse(m.contenu):m.contenu; titres=(c?.blocs||[]).map(b=>b?.titre).filter(Boolean).slice(0,8); }catch(_){}
  return`${m.ordre??i+1}. ${m.titreModule}${m.descriptionModule?` — ${m.descriptionModule}`:""}${titres.length?` (notions : ${titres.join(", ")})`:""}`; }).join("\n");
const texteContexteFormation=({formation,modules})=>`\nFormation concernée : « ${formation.titre} »\nDescription : ${formation.description||"—"}\nModules déjà existants :\n${modules.length?resumerModulesPourPrompt(modules):"(aucun)"}\nLe nouveau module doit COMPLÉTER cette formation, sans répéter.`;

/* ================= QUIZ BDD ================= */
const chargerQuestionsQuiz=async(codeQuiz)=>{
  const questionsBDD=await QuestionModel.findAll({where:{codeQuiz},order:[["numQuestion","ASC"]]});
  const questions=[];
  for(const q of questionsBDD){ const reponses=await ReponseModel.findAll({where:{numQuestion:q.numQuestion}});
    questions.push({typeQuestion:q.typeQuestion,enonce:q.enonce,points:q.points,difficulte:q.difficulte||"moyen",
      explication:q.explication||"",reponses:reponses.map(r=>({libelle:r.libelle,esCorrect:Boolean(r.estCorrecte??r.esCorrect)}))}); }
  return questions; };
const trouverQuizExistant=async({codeQuiz,numFormation,typeQuiz,idFormateur})=>{
  if(codeQuiz){ const quiz=await QuizModel.findByPk(codeQuiz); if(!quiz)throw erreurHttp("Quiz introuvable.",404);
    if(quiz.idFormateur!=null&&idFormateur&&Number(quiz.idFormateur)!==Number(idFormateur))throw erreurHttp("Ce quiz ne t'appartient pas.",403);
    return quiz; }
  if(numFormation){ const where={numFormation}; if(typeQuiz)where.typeQuiz=typeQuiz; if(idFormateur)where.idFormateur=idFormateur;
    const quiz=await QuizModel.findOne({where,order:[["codeQuiz","DESC"]]});
    if(!quiz)throw erreurHttp("Aucun quiz trouvé pour cette formation.",404);
    return quiz; }
  throw erreurHttp("Envoie codeQuiz ou numFormation.",400); };
const creerQuizBDD=async({questions,nomQuiz,descriptionQuiz,duree,seuilReussite,difficulte,codeModule,numFormation,idFormateur,lancerErreur=false})=>{
  if(!idFormateur||(!codeModule&&!numFormation)){ if(lancerErreur)throw erreurHttp("Formateur ou formation non identifié.",400); return null; }
  if(!Array.isArray(questions)||questions.length===0){ if(lancerErreur)throw erreurHttp("Aucune question à enregistrer.",400); return null; }
  const transaction=await sequelize.transaction();
  try{
    const quiz=await QuizModel.create({nomQuiz:nomQuiz||"Quiz généré par IA",descriptionQuiz:descriptionQuiz||"",
      duree:Number(duree)||20,seuilReussite:Number(seuilReussite)||70,typeQuiz:codeModule?"module":"final",
      codeModule:codeModule||null,numFormation:numFormation||null,idFormateur,...champDifficulte(QuizModel,difficulte)},{transaction});
    for(const q of normaliserQuestions(questions)){
      const question=await QuestionModel.create({typeQuestion:q.typeQuestion,enonce:q.enonce,points:q.points,codeQuiz:quiz.codeQuiz,...champDifficulte(QuestionModel,q.difficulte)},{transaction});
      for(const r of q.reponses)await ReponseModel.create({libelle:r.libelle,estCorrecte:r.esCorrect,numQuestion:question.numQuestion},{transaction});
    }
    await transaction.commit();
    return{codeQuiz:quiz.codeQuiz,nomQuiz:quiz.nomQuiz,descriptionQuiz:quiz.descriptionQuiz,duree:quiz.duree,seuilReussite:quiz.seuilReussite,typeQuiz:quiz.typeQuiz,difficulte:difficulte||null};
  }catch(error){ await transaction.rollback(); if(lancerErreur)throw error; return null; } };
const remplacerQuestionsQuiz=async(quiz,nouvellesQuestions,meta={})=>{
  const questions=normaliserQuestions(nouvellesQuestions);
  if(questions.length===0)throw erreurHttp("La modification n'a produit aucune question.",502);
  const transaction=await sequelize.transaction();
  try{
    const anciennes=await QuestionModel.findAll({where:{codeQuiz:quiz.codeQuiz},transaction});
    for(const q of anciennes)await ReponseModel.destroy({where:{numQuestion:q.numQuestion},transaction});
    await QuestionModel.destroy({where:{codeQuiz:quiz.codeQuiz},transaction});
    if(meta.nomQuiz)quiz.nomQuiz=String(meta.nomQuiz).slice(0,100);
    if(meta.descriptionQuiz!==undefined)quiz.descriptionQuiz=meta.descriptionQuiz;
    if(meta.duree)quiz.duree=Number(meta.duree);
    if(meta.seuilReussite)quiz.seuilReussite=Number(meta.seuilReussite);
    Object.assign(quiz,champDifficulte(QuizModel,meta.difficulte));
    await quiz.save({transaction});
    for(const q of questions){
      const question=await QuestionModel.create({typeQuestion:q.typeQuestion,enonce:q.enonce,points:q.points,codeQuiz:quiz.codeQuiz,...champDifficulte(QuestionModel,q.difficulte)},{transaction});
      for(const r of q.reponses)await ReponseModel.create({libelle:r.libelle,estCorrecte:r.esCorrect,numQuestion:question.numQuestion},{transaction});
    }
    await transaction.commit(); return{quiz,questions};
  }catch(e){ await transaction.rollback(); throw e; } };
const supprimerQuizFinalExistant=async(numFormation)=>{
  const existant=await QuizModel.findOne({where:{numFormation,typeQuiz:"final"}}); if(!existant)return false;
  const questions=await QuestionModel.findAll({where:{codeQuiz:existant.codeQuiz}});
  for(const q of questions)await ReponseModel.destroy({where:{numQuestion:q.numQuestion}});
  await QuestionModel.destroy({where:{codeQuiz:existant.codeQuiz}}); await existant.destroy(); return true; };
const creerQuizFinalAutomatique=async(numFormation,idFormateur,options={})=>{
  const contexte=await chargerContexteFormation(numFormation,idFormateur);
  if(!contexte.modules.length)throw erreurHttp("Formation sans module.",400);
  const remplace=await supprimerQuizFinalExistant(numFormation);
  const nombre=Math.min(Math.max(Number(options.nombreQuestions)||10,3),30);
  const difficulte=["facile","moyen","difficile","mixte"].includes(options.difficulte)?options.difficulte:"mixte";
  const langue=LANGUES[detecterLangue(contexte.formation.titre)]||"français";
  const resultat=await demanderJSON(systemeQuizFinal(langue,nombre,difficulte),
    `Formation : ${contexte.formation.titre}\nDescription : ${contexte.formation.description||"—"}\nModules :\n${resumerModulesPourPrompt(contexte.modules)}\nNombre de questions : ${nombre}`,
    0.6,{maxTokens:9000,timeout:90000});
  let questions=normaliserQuestions(resultat.data.questions||[]).slice(0,nombre);
  if(!questions.length)throw erreurHttp("Aucune question générée pour le quiz final.",502);
  questions=questions.map(q=>{ const d=difficulte==="mixte"?q.difficulte:difficulte; return{...q,difficulte:d,points:POINTS_PAR_DIFFICULTE[d]||1}; });
  const quiz=await creerQuizBDD({nomQuiz:String(resultat.data.nomQuiz||`Évaluation finale – ${contexte.formation.titre}`).slice(0,100),
    descriptionQuiz:resultat.data.descriptionQuiz||"",duree:options.duree??resultat.data.duree??Math.max(10,nombre*2),
    seuilReussite:options.seuilReussite??resultat.data.seuilReussite??70,difficulte,questions,numFormation,idFormateur,lancerErreur:true});
  return{quiz,questions,fournisseurIA:resultat.fournisseur,remplace}; };

/* ================= MODIFIER QUIZ ================= */
const modifierQuizExistant=async({codeQuiz,numFormation,typeQuiz,idFormateur,instruction,questionsFournies,mode,meta})=>{
  const quiz=await trouverQuizExistant({codeQuiz,numFormation,typeQuiz,idFormateur});
  const modeFinal=mode||detecterModeModificationQuiz(instruction||"");
  const pasDeQuestions=!Array.isArray(questionsFournies)||questionsFournies.length===0;
  const anciennesQuestions=await chargerQuestionsQuiz(quiz.codeQuiz);
  const {seuil,duree}=extraireSeuilDuree(instruction||"");
  if(pasDeQuestions&&demandeUniquementSeuilDuree(instruction||"")){
    const nouveauSeuil=meta?.seuilReussite!=null?Number(meta.seuilReussite):seuil;
    const nouvelleDuree=meta?.duree!=null?Number(meta.duree):duree;
    if(nouveauSeuil==null&&nouvelleDuree==null)throw erreurHttp("Valeur introuvable. Ex : « mets le seuil à 80% et la durée à 15 minutes ».",400);
    const parametres={ancienSeuil:Number(quiz.seuilReussite),ancienneDuree:Number(quiz.duree),
      seuilChange:nouveauSeuil!=null,dureeChange:nouvelleDuree!=null};
    if(nouveauSeuil!=null)quiz.seuilReussite=nouveauSeuil;
    if(nouvelleDuree!=null)quiz.duree=nouvelleDuree;
    await quiz.save();
    parametres.nouveauSeuil=Number(quiz.seuilReussite); parametres.nouvelleDuree=Number(quiz.duree);
    return{quiz,questions:anciennesQuestions,mode:"parametres",fournisseurIA:null,parametres};
  }
  if(pasDeQuestions&&modeFinal==="supprimer"){
    const n=detecterNombreAModifier(instruction||"")||1;
    if(anciennesQuestions.length<=n)throw erreurHttp(`Impossible : le quiz n'a que ${anciennesQuestions.length} question(s), il doit en rester au moins 1.`,400);
    const restantes=anciennesQuestions.slice(0,anciennesQuestions.length-n);
    const r=await remplacerQuestionsQuiz(quiz,restantes,{
      ...(seuil!=null?{seuilReussite:seuil}:{}),...(duree!=null?{duree}:{})});
    return{quiz:r.quiz,questions:r.questions,mode:"supprimer",fournisseurIA:null,
      anciennesCount:anciennesQuestions.length,nombreModifie:n};
  }
  if(pasDeQuestions&&modeFinal==="ajouter"){
    const n=detecterNombreAModifier(instruction||"")||3;
    const difficulte=detecterDifficulte(instruction||"");
    const langue=LANGUES[detecterLangue(instruction||quiz.nomQuiz)]||"français";
    const listeAncienne=anciennesQuestions.map((q,i)=>`${i+1}. ${q.enonce}`).join("\n");
    const resultat=await demanderJSON(systemeAjouterQuestions(langue,n,difficulte),
      `Quiz : « ${quiz.nomQuiz} »\nDemande : ${instruction}\nQuestions déjà présentes (NE PAS répéter) :\n${listeAncienne}\nGénère EXACTEMENT ${n} nouvelle(s) question(s) sur le même sujet.`,
      0.6,{maxTokens:6000,timeout:90000});
    const nouvelles=normaliserQuestions(resultat.data.questions||[]).slice(0,n);
    if(!nouvelles.length)throw erreurHttp("Aucune nouvelle question générée.",502);
    const r=await remplacerQuestionsQuiz(quiz,[...anciennesQuestions,...nouvelles],{
      ...(seuil!=null?{seuilReussite:seuil}:{}),...(duree!=null?{duree}:{})});
    return{quiz:r.quiz,questions:r.questions,mode:"ajouter",fournisseurIA:resultat.fournisseur,
      anciennesCount:anciennesQuestions.length,nombreModifie:nouvelles.length};
  }
  if(!pasDeQuestions){
    const r=await remplacerQuestionsQuiz(quiz,questionsFournies,meta||{});
    return{quiz:r.quiz,questions:r.questions,mode:modeFinal,fournisseurIA:null};
  }
  if(!anciennesQuestions.length)throw erreurHttp("Ce quiz n'a aucune question à modifier.",400);
  const langue=LANGUES[detecterLangue(instruction||quiz.nomQuiz)]||"français";
  const listeAncienne=anciennesQuestions.map((q,i)=>{
    const reponses=q.reponses.map((r,j)=>`${String.fromCharCode(65+j)}. ${r.libelle}${r.esCorrect?" ✅":""}`).join("\n");
    return`Question ${i+1} [${q.difficulte}] : ${q.enonce}\n${reponses}`; }).join("\n\n");
  const resultat=await demanderJSON(systemeModifierQuiz(langue,modeFinal),
    `Quiz : « ${quiz.nomQuiz} » durée ${quiz.duree} seuil ${quiz.seuilReussite}%\nMode : ${modeFinal}\nDemande : ${instruction}\n\nANCIEN QUIZ :\n${listeAncienne}\n\nRenvoie le quiz complet après modification.`,
    0.6,{maxTokens:9000,timeout:90000});
  const nouvellesQuestions=normaliserQuestions(resultat.data.questions||[]);
  if(!nouvellesQuestions.length)throw erreurHttp("Aucune question retournée.",502);
  const remplace=await remplacerQuestionsQuiz(quiz,nouvellesQuestions,{
    nomQuiz:resultat.data.nomQuiz,descriptionQuiz:resultat.data.descriptionQuiz,
    duree:duree??resultat.data.duree,seuilReussite:seuil??resultat.data.seuilReussite,
    difficulte:resultat.data.difficulte});
  return{quiz:remplace.quiz,questions:remplace.questions,mode:modeFinal,fournisseurIA:resultat.fournisseur,anciennesCount:anciennesQuestions.length};
};
const phraseConfirmationParametres=(quiz,p)=>{ const lignes=[];
  if(p?.seuilChange)lignes.push(`• Seuil de réussite : ${p.ancienSeuil}% → ${p.nouveauSeuil}%`);
  if(p?.dureeChange)lignes.push(`• Durée : ${p.ancienneDuree} min → ${p.nouvelleDuree} min`);
  return`✅ C'est modifié pour « ${quiz.nomQuiz} » :\n${lignes.join("\n")}\nLes questions n'ont pas changé.`; };
const phraseConfirmationModification=(resultat)=>{
  if(resultat.mode==="parametres")return phraseConfirmationParametres(resultat.quiz,resultat.parametres);
  if(resultat.mode==="ajouter")return`✅ ${resultat.nombreModifie} question(s) ajoutée(s) à « ${resultat.quiz.nomQuiz} » : ${resultat.anciennesCount} → ${resultat.questions.length} questions. Les anciennes n'ont pas changé.`;
  if(resultat.mode==="supprimer")return`✅ ${resultat.nombreModifie} question(s) supprimée(s) de « ${resultat.quiz.nomQuiz} » : ${resultat.anciennesCount} → ${resultat.questions.length} questions.`;
  return`Quiz « ${resultat.quiz.nomQuiz} » modifié ✅ ${resultat.questions.length} question(s). Vérifie dans Quiz et évaluations.`; };

/* ================= DÉTECTION D'ACTION ================= */
const detecterAction=(message="",numFormation=null)=>{
  if(detecterQuestionCreatrice(message))return"createur";
  const t=normaliserTexte(message);
  if(/^(salut|bonjour|bonsoir|hello|hi|hey|salama|manao ahoana)\b/.test(t))return"salutation";
  const veutCreer=/(cree|creer|genere|generer|fais|faire)/.test(t);
  if(!numFormation&&veutCreer&&/formation/.test(t)&&/modules?/.test(t))return"creer_formation";
  const veutModifier=/(modif|chang|corrige|ajout|rajout|supprim|enlev|retir|effac|remplac|refais|mets|met|passe|augmente|diminue|baisse|\badd\b|\bremove\b|\bdelete\b)/.test(t);
  const parleQuiz=/(quiz|question|evaluation|seuil|taux|reussite|duree)/.test(t);
  if(veutModifier&&parleQuiz)return"modifier_quiz";
  if(/(quiz|evaluation|examen|qcm).{0,30}(final|finale|certificat)/.test(t)||/(final|finale|certificat).{0,30}(quiz|evaluation|examen)/.test(t))return"quiz_final";
  if(!numFormation&&veutCreer&&/formation/.test(t))return"creer_formation";
  if(/(amelior|corrig|reformul)/.test(t))return"ameliorer";
  if(/(conseil|recommand|comment faire|aide-moi)/.test(t))return"conseil";
  if(/(idee|proposition de sujet|sujet de formation)/.test(t))return"idee";
  if(/(explique|definition|qu'est-ce que|c'est quoi)/.test(t))return"expliquer";
  if(/(quiz|questionnaire|evaluation|qcm|questions)/.test(t))return"generer_quiz";
  if(/(module|chapitre|cours)/.test(t))return"creer_module";
  if(/(formation|parcours)/.test(t))return"creer_formation";
  return"discuter"; };

const creerFormationCompleteBDD=async(formationNormalisee,idFormateur)=>{
  if(!idFormateur)throw new Error("Formateur non identifié. Reconnecte-toi.");
  if(!formationNormalisee.modules?.length)throw new Error("La formation IA n'a aucun module.");
  const transaction=await sequelize.transaction();
  try{
    const formationCreee=await FormationModel.create({titre:formationNormalisee.titre,description:formationNormalisee.description,
      dateDebut:new Date(),dateFin:null,idFormateur,actif:true,publie:false},{transaction});
    const numFormation=numeroFormation(formationCreee); const modulesCrees=[],modulesEnEchec=[];
    for(const m of formationNormalisee.modules){
      try{ modulesCrees.push(await ModuleModel.create({titreModule:m.titreModule,descriptionModule:m.descriptionModule,
        ordre:m.ordre,numFormation,idFormateur,contenu:JSON.stringify({...m.contenu,contenus:m.contenus||[]})},{transaction}));
      }catch(e){ modulesEnEchec.push({titre:m.titreModule,erreur:e.message}); } }
    if(modulesCrees.length===0)throw new Error("0 module créé : "+modulesEnEchec.map(x=>x.erreur).join(" | "));
    await transaction.commit(); formationCreee.publie=false;
    return{formation:formationCreee,modulesCrees,modulesEnEchec};
  }catch(e){ await transaction.rollback(); throw e; } };
const ajouterQuizFinalSiDemande=async(body,cree,idFormateur,params={})=>{
  if(!(body?.genererQuizFinal===true||params.demandeDansMessage===true))return{};
  try{ const qf=await creerQuizFinalAutomatique(numeroFormation(cree.formation),idFormateur,{
      nombreQuestions:params.nombreQuestions??body?.nombreQuestionsFinal,difficulte:params.difficulte??body?.difficulteFinal,
      seuilReussite:params.seuilReussite??body?.seuilReussiteFinal,duree:params.duree??body?.dureeFinal});
    return{quizFinal:qf.quiz,quizFinalQuestions:qf.questions.length};
  }catch(e){ return{quizFinalErreur:e.message}; } };
const envoyerErreur=(res,error,prefixe="")=>res.status(Number.isInteger(error?.status)?error.status:500).json({message:prefixe+error.message});

/* ================= CHAT IA ================= */
exports.chatIA=async(req,res)=>{
  try{
    const message=String(req.body?.message||"").trim();
    if(!message)return res.status(400).json({message:"Veuillez saisir un message."});
    const langue=detecterLangue(message); const langueComplete=LANGUES[langue]||"français";
    let numFormation=Number(req.body?.numFormation)||null;
    const codeQuiz=Number(req.body?.codeQuiz)||null;
    const action=detecterAction(message,numFormation);
    const compte=await getCompteFormateur(req);
    const idFormateur=compte.idFormateur||getIdFormateur(req);
    const contexteCompte=texteCompteFormateur(compte);
    const historique=getHistorique(idFormateur);
    ajouterHistorique(idFormateur,"user",message);
    const messagesHistorique=historique.map(h=>({role:h.role==="assistant"?"assistant":"user",content:h.content}));
    const finir=(texteReponse,actionFinale,extras={})=>{ ajouterHistorique(idFormateur,"assistant",texteReponse);
      return res.json({reponse:texteReponse,action:actionFinale,version:VERSION,...extras,
        compte:{idFormateur,nom:compte.nom,prenom:compte.prenom,email:compte.email,role:compte.role}}); };
    if(action==="createur")return finir(reponseCreatrice(langue),"createur",{createur:{nomPublic:CREATRICE.nomPublic,role:CREATRICE.role}});
    if(action==="salutation")return finir(`${obtenirSalutation()} ! Je suis l'assistant IA de Learning Pro. Je peux créer des formations, des modules, des quiz et le quiz final de certification. Que souhaitez-vous faire ?`,"salutation");
    if(action==="modifier_quiz"){
      if(!codeQuiz&&!numFormation){ const trouvee=await trouverFormationParNom(message,idFormateur); if(trouvee)numFormation=numeroFormation(trouvee); }
      if(!codeQuiz&&!numFormation)return finir("Choisis la formation dans « Formation concernée » ou écris son nom, ex : « modifie le quiz final de ma formation Vue.js ».", "modifier_quiz");
      const resultat=await modifierQuizExistant({codeQuiz:codeQuiz||null,numFormation:numFormation||null,
        typeQuiz:codeQuiz?null:/final|certificat/i.test(message)?"final":null,
        idFormateur,instruction:message,mode:detecterModeModificationQuiz(message)});
      return finir(phraseConfirmationModification(resultat),"modifier_quiz",
        {quiz:resultat.quiz,questions:resultat.questions,mode:resultat.mode,
         parametres:resultat.parametres||null,nombreModifie:resultat.nombreModifie||null,fournisseurIA:resultat.fournisseurIA});
    }
    if(action==="quiz_final"){
      if(!numFormation){ const trouvee=await trouverFormationParNom(message,idFormateur); if(trouvee)numFormation=numeroFormation(trouvee); }
      if(!numFormation)return finir("Choisis la formation ou écris son nom, ex : « crée un quiz final pour ma formation Vue.js ».","quiz_final");
      const{seuil,duree}=extraireSeuilDuree(message);
      const cree=await creerQuizFinalAutomatique(numFormation,idFormateur,{
        nombreQuestions:detecterNombreQuestions(message,10),difficulte:detecterDifficulte(message),
        seuilReussite:seuil??undefined,duree:duree??undefined});
      const contexte=await chargerContexteFormation(numFormation,idFormateur);
      return finir(`Quiz final ${cree.remplace?"remplacé":"créé"} pour « ${contexte.formation.titre} » : ${cree.questions.length} questions, seuil ${cree.quiz.seuilReussite}%, durée ${cree.quiz.duree} min. Formation en ${contexte.formation.publie?"PUBLIÉ":"BROUILLON"}.`,
        "quiz_final",{quizFinal:{numFormation,quiz:cree.quiz,questions:cree.questions},fournisseurIA:cree.fournisseurIA});
    }
    if(action==="creer_formation"){
      const nbModules=detecterNombreModules(message,3);
      const veutQuiz=/quiz/.test(normaliserTexte(message));
      const{seuil,duree}=extraireSeuilDuree(message);
      const paramsQuiz={demandeDansMessage:veutQuiz,nombreQuestions:detecterNombreQuestions(message,10),
        difficulte:detecterDifficulte(message),seuilReussite:seuil??undefined,duree:duree??undefined};
      const resultat=await demanderJSON(systemeFormation(langueComplete,nbModules)+`\nContexte compte : ${contexteCompte}`,
        `Crée une formation complète avec EXACTEMENT ${nbModules} modules.\nDemande du formateur : ${message}`,0.7,{maxTokens:12000,timeout:90000});
      const formation=normaliserFormation(resultat.data); formation.publie=false;
      formation.modules=formation.modules.slice(0,nbModules);
      if(req.body?.creerDirectement===true||req.body?.creeDirectement===true||req.body?.creerEnBDD===true){
        const cree=await creerFormationCompleteBDD(formation,idFormateur);
        const extra=await ajouterQuizFinalSiDemande(req.body,cree,idFormateur,paramsQuiz);
        let texte=`Formation « ${formation.titre} » créée avec ${cree.modulesCrees.length} module(s), en BROUILLON. Vérifie-la puis publie-la.`;
        if(extra.quizFinal)texte+=` Quiz final créé : ${extra.quizFinalQuestions} questions, seuil ${extra.quizFinal.seuilReussite}%, durée ${extra.quizFinal.duree} min.`;
        if(extra.quizFinalErreur)texte+=` Quiz final non créé : ${extra.quizFinalErreur}`;
        return finir(texte,"creer_formation",{formation:cree.formation,modulesCrees:cree.modulesCrees.length,modulesEnEchec:cree.modulesEnEchec,...extra,fournisseurIA:resultat.fournisseur});
      }
      let texte=`Proposition : « ${formation.titre} », ${formation.modules.length} module(s), en BROUILLON.`;
      if(veutQuiz){ texte+=` Quiz final demandé : ${paramsQuiz.nombreQuestions} questions`;
        if(seuil)texte+=`, seuil ${seuil}%`; if(duree)texte+=`, durée ${duree} min`; texte+="."; }
      return finir(texte,"creer_formation",{formation,quizFinalParams:veutQuiz?paramsQuiz:null,fournisseurIA:resultat.fournisseur});
    }
    if(action==="creer_module"){
      const contexte=numFormation?await chargerContexteFormation(numFormation,idFormateur):null;
      const prompt=contexte?`Crée un module complet : ${message}\n${texteContexteFormation(contexte)}`:`Crée un module complet : ${message}`;
      const resultat=await demanderJSON(systemeModule(langueComplete)+`\nContexte compte : ${contexteCompte}`,prompt,0.7,{maxTokens:8000,timeout:90000});
      const module=completerContenus(normaliserModulePourBDD(resultat.data,1));
      if(contexte){ module.ordre=prochainOrdre(contexte.modules); module.ordreModule=module.ordre; }
      return finir(`Module « ${module.titreModule} » prêt${contexte?` pour « ${contexte.formation.titre} »`:""}.`,"creer_module",{module,numFormation,fournisseurIA:resultat.fournisseur});
    }
    if(action==="generer_quiz"){
      const difficulte=detecterDifficulte(message); const{seuil,duree}=extraireSeuilDuree(message);
      const resultat=await demanderJSON(systemeQuiz(langueComplete,difficulte)+`\nContexte compte : ${contexteCompte}`,
        `Crée un quiz de ${detecterNombreQuestions(message,10)} questions.\nDemande : ${message}`);
      const questions=normaliserQuestions(resultat.data.questions||[]).map(q=>({...q,difficulte:difficulte==="mixte"?q.difficulte:difficulte}));
      const quiz={nomQuiz:resultat.data.nomQuiz||"Quiz généré par IA",descriptionQuiz:resultat.data.descriptionQuiz||"",
        duree:duree??Number(resultat.data.duree)??20,seuilReussite:seuil??Number(resultat.data.seuilReussite)??70,difficulte};
      let quizBDD=null;
      if(req.body?.creerDirectement===true)quizBDD=await creerQuizBDD({...quiz,questions,codeModule:req.body?.codeModule,numFormation:req.body?.numFormation,idFormateur});
      return finir(quizBDD?"Quiz généré et enregistré.":"Quiz prêt, vérifie les questions.","generer_quiz",
        {quiz:quizBDD||quiz,questions,creeDirectement:Boolean(quizBDD),fournisseurIA:resultat.fournisseur});
    }
    const promptsSimples={
      ameliorer:`Expert pédagogie. Améliore le texte en ${langueComplete}, retourne uniquement le texte amélioré.`,
      conseil:`Conseiller pédagogique Learning Pro. Conseils pratiques en ${langueComplete}.`,
      idee:`Expert ingénierie de formation. Idées structurées en ${langueComplete}.`,
      expliquer:`Enseignant expert. Explique clairement en ${langueComplete} avec exemples.`};
    if(promptsSimples[action]){
      const resultat=await appelerIA([{role:"system",content:`${promptsSimples[action]}\n${contexteCompte}\n${REGLE_CREATRICE}`},...messagesHistorique,{role:"user",content:message}]);
      return finir(resultat.texte,action,{fournisseurIA:resultat.fournisseur});
    }
    const resultat=await appelerIA([{role:"system",content:`Assistant Learning Pro (formations, modules, évaluations, certificats). Réponds en ${langueComplete}, uniquement à la demande.\n${contexteCompte}\n${REGLE_CREATRICE}`},...messagesHistorique,{role:"user",content:message}]);
    return finir(resultat.texte,"discuter",{fournisseurIA:resultat.fournisseur});
  }catch(error){
    console.error("Erreur chat IA:",error);
    if(error?.status&&error.status!==500)return res.status(error.status).json({message:error.message});
    return res.json({reponse:"Désolé, petit souci 😅 Réessaie dans quelques secondes.",action:"erreur",version:VERSION,erreurTechnique:error.message});
  }
};
exports.getHistoriqueChat=async(req,res)=>{ const compte=await getCompteFormateur(req);
  return res.json({success:true,historique:getHistorique(compte.idFormateur),compte}); };
exports.effacerHistoriqueChat=async(req,res)=>{ const id=getIdFormateur(req);
  if(id)historiqueParFormateur.delete(Number(id));
  return res.json({success:true,message:"Historique effacé."}); };

/* ================= ENDPOINTS DIRECTS ================= */
exports.generateQuiz=async(req,res)=>{ try{
  const difficulte=["facile","moyen","difficile","mixte"].includes(req.body?.difficulte)?req.body.difficulte:"mixte";
  const langue=LANGUES[detecterLangue(req.body?.description||req.body?.sujet||"")]||"français";
  const resultat=await demanderJSON(systemeQuiz(langue,difficulte),
    `Sujet : ${req.body?.sujet||req.body?.nomQuiz||"Formation"}\nDescription : ${req.body?.description||""}\nQuestions : ${Number(req.body?.nombreQuestions)||10}\nNiveau : ${req.body?.niveau||"Intermédiaire"}`);
  const questions=normaliserQuestions(resultat.data.questions||[]);
  const quiz={nomQuiz:resultat.data.nomQuiz||req.body?.nomQuiz||"Quiz IA",descriptionQuiz:resultat.data.descriptionQuiz||"",
    duree:Number(req.body?.duree||resultat.data.duree)||20,seuilReussite:Number(req.body?.seuilReussite||resultat.data.seuilReussite)||70,difficulte};
  let quizBDD=null;
  if(req.body?.creerDirectement===true)quizBDD=await creerQuizBDD({...quiz,questions,codeModule:req.body?.codeModule,numFormation:req.body?.numFormation,idFormateur:getIdFormateur(req)});
  return res.json({success:true,quiz:quizBDD||quiz,questions,creeDirectement:Boolean(quizBDD),version:VERSION,fournisseurIA:resultat.fournisseur});
}catch(error){ return res.status(500).json({message:"Erreur génération quiz : "+error.message}); } };

exports.generateFormation=async(req,res)=>{ try{
  const nbModules=Number(req.body?.nombreModules)||detecterNombreModules(req.body?.prompt||"",4);
  const langue=LANGUES[detecterLangue(req.body?.description||req.body?.titre||req.body?.prompt||"")]||"français";
  const resultat=await demanderJSON(systemeFormation(langue,nbModules),
    `Demande : ${req.body?.prompt||req.body?.description||""}\nTitre : ${req.body?.titre||""}\nModules : ${nbModules}\nNiveau : ${req.body?.niveau||"Débutant"}`,
    0.7,{maxTokens:12000,timeout:90000});
  const formation=normaliserFormation(resultat.data); formation.publie=false; formation.modules=formation.modules.slice(0,nbModules);
  if(req.body?.creerDirectement===true||req.body?.creerEnBDD===true){
    const cree=await creerFormationCompleteBDD(formation,getIdFormateur(req));
    const extra=await ajouterQuizFinalSiDemande(req.body,cree,getIdFormateur(req));
    return res.json({success:true,formation:cree.formation,modulesCrees:cree.modulesCrees.length,modulesEnEchec:cree.modulesEnEchec,...extra,action:"creer_formation",version:VERSION,fournisseurIA:resultat.fournisseur});
  }
  return res.json({success:true,formation,action:"creer_formation",version:VERSION,fournisseurIA:resultat.fournisseur});
}catch(error){ return res.status(500).json({message:"Erreur génération formation : "+error.message}); } };

exports.generateModule=async(req,res)=>{ try{
  const numFormation=Number(req.body?.numFormation)||null;
  const contexte=numFormation?await chargerContexteFormation(numFormation,getIdFormateur(req)):null;
  const langue=LANGUES[detecterLangue(req.body?.description||req.body?.titre||req.body?.prompt||"")]||"français";
  const resultat=await demanderJSON(systemeModule(langue),
    `Demande : ${req.body?.prompt||""}\nTitre : ${req.body?.titre||req.body?.titreModule||""}\nDescription : ${req.body?.description||""}\nNiveau : ${req.body?.niveau||"Débutant"}\n${contexte?texteContexteFormation(contexte):""}`,
    0.7,{maxTokens:8000,timeout:90000});
  const module=completerContenus(normaliserModulePourBDD(resultat.data,1));
  if(contexte){ module.ordre=prochainOrdre(contexte.modules); module.ordreModule=module.ordre; }
  return res.json({success:true,module,numFormation,action:"creer_module",version:VERSION,fournisseurIA:resultat.fournisseur});
}catch(error){ return envoyerErreur(res,error,"Erreur génération module : "); } };

exports.creerFormationIA=async(req,res)=>{ try{
  const formation=normaliserFormation(req.body?.formation||req.body||{}); formation.publie=false;
  const cree=await creerFormationCompleteBDD(formation,getIdFormateur(req));
  const extra=await ajouterQuizFinalSiDemande(req.body,cree,getIdFormateur(req),{
    demandeDansMessage:req.body?.quizFinalParams!=null,nombreQuestions:req.body?.quizFinalParams?.nombreQuestions,
    difficulte:req.body?.quizFinalParams?.difficulte,seuilReussite:req.body?.quizFinalParams?.seuilReussite,duree:req.body?.quizFinalParams?.duree});
  return res.json({success:true,formation:cree.formation,modulesCrees:cree.modulesCrees.length,modulesEnEchec:cree.modulesEnEchec,...extra,
    message:`Formation créée en BROUILLON avec ${cree.modulesCrees.length} module(s).`});
}catch(e){ return res.status(500).json({message:e.message}); } };

exports.creerQuizFinalIA=async(req,res)=>{ try{
  const idFormateur=getIdFormateur(req); let numFormation=Number(req.body?.numFormation)||null;
  if(!numFormation&&(req.body?.titreFormation||req.body?.titre)){
    const trouvee=await trouverFormationParNom(req.body.titreFormation||req.body.titre,idFormateur);
    if(trouvee)numFormation=numeroFormation(trouvee); }
  if(!idFormateur)return res.status(401).json({message:"Formateur non identifié."});
  if(!numFormation)return res.status(400).json({message:"numFormation obligatoire."});
  const questionsFournies=Array.isArray(req.body?.questions)?req.body.questions:[];
  if(!questionsFournies.length){
    const cree=await creerQuizFinalAutomatique(numFormation,idFormateur,{
      nombreQuestions:req.body?.nombreQuestions,difficulte:req.body?.difficulte,
      seuilReussite:req.body?.seuilReussite,duree:req.body?.duree});
    return res.json({success:true,quiz:cree.quiz,questions:cree.questions,remplace:cree.remplace,version:VERSION,fournisseurIA:cree.fournisseurIA});
  }
  await chargerContexteFormation(numFormation,idFormateur);
  await supprimerQuizFinalExistant(numFormation);
  const q=req.body?.quiz||{}; const questions=normaliserQuestions(questionsFournies);
  const quiz=await creerQuizBDD({nomQuiz:String(q.nomQuiz||"Évaluation finale").slice(0,100),descriptionQuiz:q.descriptionQuiz||"",
    duree:q.duree,seuilReussite:q.seuilReussite,difficulte:q.difficulte,questions,numFormation,idFormateur,lancerErreur:true});
  return res.json({success:true,quiz,questions,version:VERSION});
}catch(e){ return envoyerErreur(res,e); } };

exports.modifierQuizIA=async(req,res)=>{ try{
  const idFormateur=getIdFormateur(req);
  if(!idFormateur)return res.status(401).json({message:"Formateur non identifié."});
  let numFormation=Number(req.body?.numFormation)||null;
  if(!numFormation&&(req.body?.titreFormation||req.body?.titre)){
    const trouvee=await trouverFormationParNom(req.body.titreFormation||req.body.titre,idFormateur);
    if(trouvee)numFormation=numeroFormation(trouvee); }
  const instruction=String(req.body?.instruction||req.body?.message||req.body?.prompt||"");
  const questions=Array.isArray(req.body?.questions)?req.body.questions:[];
  if(!req.body?.codeQuiz&&!numFormation)return res.status(400).json({message:"codeQuiz ou numFormation obligatoire."});
  if(!instruction&&!questions.length)return res.status(400).json({message:"Dis ce que tu veux modifier."});
  const resultat=await modifierQuizExistant({codeQuiz:Number(req.body?.codeQuiz)||null,numFormation,
    typeQuiz:req.body?.typeQuiz||null,idFormateur,instruction,questionsFournies:questions,
    mode:req.body?.mode||null,meta:req.body?.quiz||null});
  return res.json({success:true,quiz:resultat.quiz,questions:resultat.questions,mode:resultat.mode,
    parametres:resultat.parametres||null,nombreModifie:resultat.nombreModifie||null,
    message:phraseConfirmationModification(resultat),version:VERSION,fournisseurIA:resultat.fournisseurIA});
}catch(e){ return envoyerErreur(res,e); } };

exports.ameliorerQuestion=async(req,res)=>{ try{
  const texte=req.body?.texte||req.body?.question||req.body?.enonce||"";
  if(!texte.trim())return res.status(400).json({message:"Texte obligatoire."});
  const resultat=await appelerIA([{role:"system",content:`Améliore cette question en ${LANGUES[detecterLangue(texte)]}, retourne uniquement la question corrigée.`},{role:"user",content:texte}]);
  return res.json({success:true,texte:resultat.texte,question:resultat.texte,version:VERSION,fournisseurIA:resultat.fournisseur});
}catch(e){ return res.status(500).json({message:e.message}); } };

exports.conseilIA=async(req,res)=>{ try{
  const message=req.body?.message||req.body?.question||req.body?.sujet||"";
  if(!message.trim())return res.status(400).json({message:"Précise ta demande."});
  if(detecterQuestionCreatrice(message)){ const texte=reponseCreatrice(detecterLangue(message));
    return res.json({success:true,conseil:texte,reponse:texte,version:VERSION}); }
  const resultat=await appelerIA([{role:"system",content:`Conseiller pédagogique Learning Pro, réponds en ${LANGUES[detecterLangue(message)]}.\n${REGLE_CREATRICE}`},{role:"user",content:message}]);
  return res.json({success:true,conseil:resultat.texte,reponse:resultat.texte,version:VERSION,fournisseurIA:resultat.fournisseur});
}catch(e){ return res.status(500).json({message:e.message}); } };

/* ================= ANALYSE DE TENTATIVE IA ================= */
const nombreValide=(v)=>{ if(v===null||v===undefined||v==="")return null;
  const n=Number(String(v).replace(",",".").replace("%","").trim()); return Number.isFinite(n)?n:null; };
const extraireScoreTentative=(contexte)=>{ const officiel=nombreValide(contexte?.tentative?.score);
  if(officiel!==null&&officiel>0)return officiel;
  const calcule=nombreValide(contexte?.scoreCalcule); if(calcule!==null&&calcule>0)return calcule;
  const details=Array.isArray(contexte?.details)?contexte.details:[];
  if(details.length>0){ const correctes=details.filter(d=>d.correct===true||d.correct===1).length;
    return Math.round((correctes/details.length)*10000)/100; }
  return officiel??calcule; };
const extraireSeuilTentative=(contexte)=>{ for(const c of[contexte?.quiz?.seuilReussite,contexte?.quiz?.seuil,contexte?.seuilReussite,contexte?.tentative?.seuilReussite]){
    const n=nombreValide(c); if(n!==null)return n; } return null; };
const estReussi=(ligne,seuilActuel)=>{ const r=sansAccent(ligne?.resultat||"");
  if(r==="reussi")return true; if(r==="echoue")return false;
  if(ligne?.reussi===true||ligne?.reussi===1)return true;
  if(ligne?.reussi===false||ligne?.reussi===0)return false;
  const s=nombreValide(ligne?.score); return seuilActuel!==null&&s!==null?s>=seuilActuel:false; };
const compterQuizFinisAvantCertificat=(historique,seuil,idTentative)=>{
  const trie=[...(historique||[])].sort((a,b)=>Number(a.idTentative)-Number(b.idTentative));
  const finis=[]; for(const h of trie){ if(String(h.statut||"").toLowerCase()!=="terminee")continue; finis.push(h); if(estReussi(h,seuil))break; }
  const rang=finis.findIndex(h=>Number(h.idTentative)===Number(idTentative))+1;
  return{finis,nbQuizFinis:finis.length,numeroTentative:rang>0?rang:null,trie}; };
const TYPES_SORTIE_IA=["sortie_onglet","sortie_fenetre","page_quittee","sortie","hors_ecran","hidden","blur"];
const calculerSurveillanceEffective=(contexte)=>{ const activites=Array.isArray(contexte?.activites)?contexte.activites:[];
  return{ nbSorties:Math.max(Number(contexte?.tentative?.nbSortiesEcran||0),activites.filter(a=>TYPES_SORTIE_IA.includes(a.type)).length),
    tempsHorsEcran:Math.max(Number(contexte?.tentative?.tempsHorsEcran||0),
      activites.filter(a=>a.type==="retour").reduce((t,a)=>t+Number(a.dureeSecondes||0),0)) }; };
const appliquerLogiqueSeuil=(analyse,score,seuilActuel,seuilAtteintReel=null)=>{
  const seuil=nombreValide(seuilActuel),scoreNum=nombreValide(score);
  if(!analyse||scoreNum===null)return analyse;
  const atteint=seuilAtteintReel!==null?seuilAtteintReel:seuil!==null?scoreNum>=seuil:null;
  if(atteint===null)return analyse;
  if(!atteint){ analyse.recommandation="refaire";
    analyse.justification=`Score ${scoreNum}% inférieur au seuil (${seuil}%) : certificat impossible. `+String(analyse.justification||"");
    if(!analyse.actionsFormateur?.some(a=>/refaire|repasser/i.test(a)))
      analyse.actionsFormateur=["Faire refaire l'évaluation à l'apprenant",...(analyse.actionsFormateur||[])];
  }else{
    analyse.recommandation=analyse.niveauRisque==="faible"?"valider":analyse.niveauRisque==="moyen"?"a_verifier":"invalider";
    const prefixe=seuil!==null&&scoreNum>=seuil?`Seuil atteint (${scoreNum}% >= ${seuil}%), risque ${analyse.niveauRisque}. `
      :`Réussi avec ${scoreNum}% (seuil actuel ${seuil}% modifié depuis), risque ${analyse.niveauRisque}. `;
    analyse.justification=prefixe+String(analyse.justification||"");
    analyse.actionsFormateur=(analyse.actionsFormateur||[]).filter(a=>!/refaire|repasser/i.test(a));
  } return analyse; };
const nettoyerTexteAnalyse=(texte,{score,seuil,nbSorties,tempsHorsEcran,seuilAtteint})=>{ let t=String(texte||"");
  if(seuilAtteint===true)t=t.replace(/[^.]*en dessous du seuil[^.]*\.\s*/gi,"").replace(/[^.]*inferieur au seuil[^.]*\.\s*/gi,"").replace(/[^.]*n'a pas atteint le seuil[^.]*\.\s*/gi,"");
  if(tempsHorsEcran>0)t=t.replace(/aucun temps hors ecran/gi,`${tempsHorsEcran}s hors écran`).replace(/pas de temps hors ecran/gi,`${tempsHorsEcran}s hors écran`);
  if(nbSorties>0)t=t.replace(/aucune sortie( d'ecran)?/gi,`${nbSorties} sortie(s) d'écran`);
  return t.replace(/(\d+(?:[.,]\d+)?)\s*%/g,(m,n)=>{ const v=Number(String(n).replace(",",".")); return v===score||v===seuil?m:`${score}%`; })
          .replace(/[^.]*erreur de calcul[^.]*\.\s*/gi,""); };
const cacheAnalyseTentative=new Map();
exports.analyserTentativeIA=async(req,res)=>{ try{
  const idFormateur=getIdFormateur(req);
  if(!idFormateur)return res.status(401).json({message:"Formateur non identifié."});
  const idTentative=Number(req.params?.id||req.body?.idTentative);
  if(!Number.isInteger(idTentative)||idTentative<1)return res.status(400).json({message:"Tentative invalide."});
  const forcer=req.body?.forcer===true||req.query?.forcer==="true";
  const cleCache=`${idTentative}:v11`;
  if(!forcer&&cacheAnalyseTentative.has(cleCache))return res.json({success:true,...cacheAnalyseTentative.get(cleCache),cache:true});
  const{obtenirContexteTentativeIA}=require("./tentativeQuizController");
  const contexte=await obtenirContexteTentativeIA(idTentative,idFormateur);
  if(contexte?.erreur)return res.status(contexte.erreur).json({message:contexte.message});
  const seuilReussite=extraireSeuilTentative(contexte); const scoreCalcule=extraireScoreTentative(contexte);
  const resultatStocke=sansAccent(contexte.resultat||contexte.tentative?.resultat||"");
  const seuilAtteint=resultatStocke==="reussi"?true:resultatStocke==="echoue"?false
    :contexte.tentative?.reussi===true||contexte.tentative?.reussi===1?true
    :contexte.tentative?.reussi===false||contexte.tentative?.reussi===0?false
    :seuilReussite!==null&&scoreCalcule!==null?scoreCalcule>=seuilReussite:null;
  const resultatReel=seuilAtteint===null?contexte.resultat:seuilAtteint?"reussi":"echoue";
  const seuilModifieDepuis=seuilAtteint===true&&seuilReussite!==null&&scoreCalcule<seuilReussite;
  const details=Array.isArray(contexte.details)?contexte.details:[];
  const nbCorrectes=details.filter(d=>d.correct===true||d.correct===1).length;
  const scoreDetails=details.length?Math.round((nbCorrectes/details.length)*100):null;
  const detailsFiables=scoreDetails!==null&&scoreCalcule!==null&&Math.abs(scoreDetails-scoreCalcule)<=1;
  const{nbQuizFinis,numeroTentative,trie}=compterQuizFinisAvantCertificat(contexte.historique,seuilReussite,idTentative);
  const{nbSorties,tempsHorsEcran}=calculerSurveillanceEffective(contexte);
  const system=`Expert évaluation et surveillance Learning Pro.\nAnalyse UNE tentative réelle, n'invente rien.\nJSON uniquement :\n{"resume":"3-4 phrases","niveauRisque":"faible | moyen | eleve","scoreRisque":0,"integrite":"...","pointsForts":[],"pointsFaibles":[],"recommandation":"valider | a_verifier | invalider | refaire","justification":"...","actionsFormateur":[]}\n1. Résultat enregistré d'abord : Échoué => refaire. Réussi => refaire INTERDIT.\n2. Si Réussi : risque faible => valider, moyen => a_verifier, eleve => invalider.\nScore officiel incontestable.`;
  const prompt=`Score officiel : ${scoreCalcule}%\nRésultat : ${resultatReel}\nSeuil atteint : ${seuilAtteint?"OUI":"NON"}\n${seuilModifieDepuis?`Seuil actuel ${seuilReussite}% modifié APRÈS, interdit de dire en dessous du seuil.`:`Seuil : ${seuilReussite}%`}\n\nApprenant : ${contexte.apprenant?`${contexte.apprenant.nom||""} ${contexte.apprenant.prenom||""}`:"inconnu"}\nQuiz : ${contexte.quiz.nomQuiz}\nFormation : ${contexte.formation?.titre||"—"}\nTentative : ${numeroTentative?`n°${numeroTentative}/${nbQuizFinis}`:"non comptée"}\nStatut : ${contexte.tentative.statut}\nSurveillance : ${contexte.tentative.statutSurveillance}\nDurée : ${contexte.dureeSecondes??"inconnue"}s\nSorties : ${nbSorties}\nTemps hors écran : ${tempsHorsEcran}s\n\nHistorique :\n${trie.map(h=>`- score ${h.score}% ${h.resultat||""} ${h.statut} sorties ${h.nbSortiesEcran} hors ${h.tempsHorsEcran}s`).join("\n")}\n\nActivités :\n${(contexte.activites||[]).slice(-30).map(a=>`- ${a.type} ${a.dateActivite}`).join("\n")||"- aucune"}\n\n${detailsFiables?`Questions ${nbCorrectes}/${details.length} :\n${details.map((d,i)=>`${i+1}. [${d.correct?"✅":"❌"}] ${d.enonce}`).join("\n")}`:"Détail non fiable : pointsFaibles = []."}`;
  const resultat=await demanderJSON(system,prompt,0.4,{maxTokens:3000,timeout:90000});
  const a=resultat.data||{};
  const nettoyer=(t)=>nettoyerTexteAnalyse(t,{score:scoreCalcule,seuil:seuilReussite,nbSorties,tempsHorsEcran,seuilAtteint});
  const analyse={resume:nettoyer(a.resume),niveauRisque:"moyen",
    scoreRisque:Math.max(0,Math.min(100,Number(a.scoreRisque)||0)),integrite:nettoyer(a.integrite),
    pointsForts:Array.isArray(a.pointsForts)?a.pointsForts.map(nettoyer):[],
    pointsFaibles:detailsFiables&&Array.isArray(a.pointsFaibles)?a.pointsFaibles.map(nettoyer):[],
    recommandation:"a_verifier",justification:nettoyer(a.justification),
    actionsFormateur:Array.isArray(a.actionsFormateur)?a.actionsFormateur.map(nettoyer):[]};
  const risqueMinimum=Math.min(100,nbSorties*10+Math.min(30,Math.floor(tempsHorsEcran/5)));
  if(analyse.scoreRisque<risqueMinimum)analyse.scoreRisque=risqueMinimum;
  analyse.niveauRisque=analyse.scoreRisque>=60?"eleve":analyse.scoreRisque>=30?"moyen":"faible";
  appliquerLogiqueSeuil(analyse,scoreCalcule,seuilReussite,seuilAtteint);
  const reponse={analyse,idTentative,apprenant:contexte.apprenant,quiz:contexte.quiz,score:scoreCalcule,
    seuilReussite,seuilAtteint,seuilModifieDepuis,resultat:resultatReel,
    nbQuizFinisAvantCertificat:nbQuizFinis,numeroTentative,nbSorties,tempsHorsEcran,version:VERSION,fournisseurIA:resultat.fournisseur};
  cacheAnalyseTentative.set(cleCache,reponse);
  return res.json({success:true,...reponse,cache:false});
}catch(error){ console.error("analyserTentativeIA:",error);
  return res.status(502).json({message:"Analyse IA impossible : "+error.message}); } };

exports.debugIA=async(req,res)=>res.json({ok:true,version:VERSION,heureMadagascar:obtenirHeureMadagascar(),
  fournisseurs:{groq:Boolean(process.env.GROQ_API_KEY),pollinations:true,gemini:Boolean(process.env.GEMINI_API_KEY)},timezone:"UTC+3"});
exports.chat=exports.chatIA;
exports.conseil=exports.conseilIA;