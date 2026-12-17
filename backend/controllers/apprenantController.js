const { Op } = require("sequelize");

const {
  Utilisateur,
  Formation,
  Module,
  SuiviFormation,
  SuiviModule,
  Quiz,
  TentativeQuiz,
  Evaluation,
  Certificat
} = require("../models");

const obtenirIdApprenant = (req) =>
  Number(req.utilisateur.idUtilisateur);

const estDesactivee = (formation) => {
  if (!formation) return false;
  return formation.actif === false || formation.actif === 0 || formation.actif === "0" || formation.actif === "false";
};

// ✅ FIX PUBLIER / DEPUBLIER : une formation est publiée seulement si publie = true / 1
const estPubliee = (formation) => {
  if (!formation) return false;
  return formation.publie === true || formation.publie === 1 || formation.publie === "1" || formation.publie === "true";
};

const estNonPubliee = (formation) => {
  return !estPubliee(formation);
};

const estVisibleApprenant = (formation) => {
  if (!formation) return false;
  return estPubliee(formation) && !estDesactivee(formation);
};

// ✅ FIX DÉSINSCRIPTION : une inscription est active seulement si actif = true / 1
const estInscriptionActive = (suivi) => {
  if (!suivi) return false;
  return suivi.actif === true || suivi.actif === 1 || suivi.actif === "1" || suivi.actif === "true" || suivi.actif == null;
};

const normaliserContenuModule = (module) => {
  if (!module) return module;

  const donnees = typeof module.toJSON === "function"
    ? module.toJSON()
    : { ...module };

  let contenu = donnees.contenu ?? donnees.urlContenu ?? donnees.cheminFichier ?? donnees.fichier ?? donnees.mediaUrl ?? "";

  if (typeof contenu === "string") {
    const brut = contenu.trim();

    if (brut) {
      try {
        contenu = JSON.parse(brut);
      } catch {
        contenu = {
          type: "texte",
          texte: brut,
          blocs: [],
          quizFin: []
        };
      }
    } else {
      contenu = {
        type: "",
        texte: "",
        blocs: [],
        quizFin: []
      };
    }
  }

  if (!contenu || typeof contenu !== "object" || Array.isArray(contenu)) {
    contenu = {
      type: "",
      texte: "",
      blocs: [],
      quizFin: []
    };
  }

  const blocs = Array.isArray(contenu.blocs)
    ? contenu.blocs
    : [];

  const quizFin = Array.isArray(contenu.quizFin)
    ? contenu.quizFin
    : [];

  return {
    ...donnees,
    contenu: {
      ...contenu,
      blocs,
      quizFin
    },
    blocs,
    quizFin
  };
};

// ✅ FIX DÉSINSCRIPTION : inscription ACTIVE uniquement
// (commencer/terminer un module exige d'être actuellement inscrit)
const verifierInscription = async (
  idApprenant,
  numFormation
) => {
  return SuiviFormation.findOne({
    where: {
      idApprenant,
      numFormation,
      actif: true
    }
  });
};

// ✅ FIX DÉSINSCRIPTION : inscription même désinscrite
// (pour réactiver l'ancienne ligne au lieu d'en créer une neuve)
const verifierInscriptionExistante = async (
  idApprenant,
  numFormation
) => {
  return SuiviFormation.findOne({
    where: {
      idApprenant,
      numFormation
    }
  });
};

const obtenirQuizFinalFormation = async (numFormation) => {
  return Quiz.findOne({
    where: {
      numFormation: Number(numFormation),
      typeQuiz: "final"
    },
    order: [["codeQuiz", "DESC"]]
  });
};

const calculerProgressionFormation = async (
  idApprenant,
  numFormation
) => {
  const modules = await Module.findAll({
    where: {
      numFormation: Number(numFormation)
    },
    order: [
      ["ordre", "ASC"],
      ["codeModule", "ASC"]
    ]
  });

  const codesModules = modules.map(
    module => Number(module.codeModule)
  );

  const suivisModules = codesModules.length
    ? await SuiviModule.findAll({
        where: {
          idApprenant,
          codeModule: {
            [Op.in]: codesModules
          }
        }
      })
    : [];

  const suivisMap = new Map(
    suivisModules.map(suivi => [
      Number(suivi.codeModule),
      suivi
    ])
  );

  const modulesAvecProgression = modules.map(module => {
    const suivi = suivisMap.get(
      Number(module.codeModule)
    );

    const donnees = normaliserContenuModule(module);

    return {
      ...donnees,
      suiviModule: suivi ? suivi.toJSON() : null,
      statut: suivi?.statut || "non_commence",
      termine: suivi?.statut === "terminee"
    };
  });

  const totalModules = modulesAvecProgression.length;

  const modulesTermines = modulesAvecProgression.filter(
    module => module.statut === "terminee"
  ).length;

  const progression = totalModules > 0
    ? Math.round(
        (modulesTermines / totalModules) * 100
      )
    : 0;

  const prochainModule =
    modulesAvecProgression.find(
      module => module.statut !== "terminee"
    ) || null;

  return {
    modules: modulesAvecProgression,
    totalModules,
    modulesTermines,
    progression,
    prochainModule,
    tousModulesTermines:
      totalModules > 0 &&
      modulesTermines === totalModules
  };
};

const ajouterProgression = async (
  formations,
  suivis,
  idApprenant,
  statutParDefaut = "en_cours"
) => {
  return Promise.all(
    formations.map(async formation => {
      const donnees = formation.toJSON
        ? formation.toJSON()
        : formation;

      const suivi = suivis.find(
        item =>
          Number(item.numFormation) ===
          Number(donnees.numFormation)
      );

      // ✅ FIX DÉSINSCRIPTION : désinscrit = pas inscrit,
      // mais la progression des modules reste affichée
      const inscrit = estInscriptionActive(suivi);

      const progression =
        await calculerProgressionFormation(
          idApprenant,
          donnees.numFormation
        );

      return {
        ...donnees,
        modules: progression.modules,
        suivi: suivi ? suivi.toJSON() : null,
        inscrit,
        statut: inscrit ? (suivi?.statut || statutParDefaut) : statutParDefaut,
        totalModules: progression.totalModules,
        modulesTermines: progression.modulesTermines,
        progression: progression.progression,
        prochainModule: progression.prochainModule,
        tousModulesTermines:
          progression.tousModulesTermines
      };
    })
  );
};

const quizReussi = async (idApprenant, quiz) => {
  const tentatives = await TentativeQuiz.findAll({
    where: {
      idApprenant,
      codeQuiz: quiz.codeQuiz,
      statut: "terminee"
    },
    order: [["dateTentative", "DESC"]]
  });

  const seuil = Number(quiz.seuilReussite);

  return tentatives.some(tentative => {
    const score = Number(tentative.score);

    return (
      Number.isFinite(score) &&
      Number.isFinite(seuil) &&
      score >= seuil
    );
  });
};

const obtenirProfil = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findOne({
      where: {
        idUtilisateur: obtenirIdApprenant(req),
        role: "apprenant"
      },
      attributes: {
        exclude: ["pwd"]
      }
    });

    if (!utilisateur) {
      return res.status(404).json({
        message: "Apprenant introuvable."
      });
    }

    return res.status(200).json({
      utilisateur
    });

  } catch (error) {
    console.error("Erreur profil apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération du profil."
    });
  }
};

const obtenirCatalogueFormations = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);

    const [formations, suivis] = await Promise.all([
      Formation.findAll({
        // ✅ FIX PUBLIER / DEPUBLIER : catalogue = seulement publiees + actives
        where: { actif: true, publie: true },
        include: [{
          model: Module,
          as: "modules",
          include: [{
            model: Quiz,
            as: "quizzes",
            required: false
          }]
        }],
        order: [
          ["dateDebut", "DESC"],
          [
            { model: Module, as: "modules" },
            "ordre",
            "ASC"
          ]
        ]
      }),

      SuiviFormation.findAll({
        where: { idApprenant }
      })
    ]);

    const formationsAvecProgression =
      await ajouterProgression(
        formations,
        suivis,
        idApprenant,
        "non_inscrit"
      );

    const numFormations = formations.map(
      formation => Number(formation.numFormation)
    );

    const quizFinaux = numFormations.length
      ? await Quiz.findAll({
          where: {
            typeQuiz: "final",
            numFormation: {
              [Op.in]: numFormations
            }
          }
        })
      : [];

    const resultat = formationsAvecProgression.map(
      formation => {
        const quizFinal = quizFinaux.find(
          quiz =>
            Number(quiz.numFormation) ===
            Number(formation.numFormation)
        );

        return {
          ...formation,
          quizFinal: quizFinal
            ? quizFinal.toJSON()
            : null
        };
      }
    );

    return res.status(200).json({
      formations: resultat
    });

  } catch (error) {
    console.error("Erreur catalogue formations :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des formations."
    });
  }
};

const obtenirFormations = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);

    const suivis = await SuiviFormation.findAll({
      // ✅ FIX DÉSINSCRIPTION : mes formations = inscriptions actives seulement
      where: { idApprenant, actif: true },
      order: [["dateDebut", "DESC"]]
    });

    const numFormations = suivis.map(
      suivi => Number(suivi.numFormation)
    );

    if (!numFormations.length) {
      return res.status(200).json({
        formations: []
      });
    }

    const formations = await Formation.findAll({
      where: {
        numFormation: {
          [Op.in]: numFormations
        },
        // ✅ FIX PUBLIER / DEPUBLIER : meme les inscrits ne voient plus une formation depubliee
        actif: true,
        publie: true
      },
      include: [{
        model: Module,
        as: "modules",
        include: [{
          model: Quiz,
          as: "quizzes",
          required: false
        }]
      }],
      order: [
        ["dateDebut", "DESC"],
        [
          { model: Module, as: "modules" },
          "ordre",
          "ASC"
        ]
      ]
    });

    const formationsAvecProgression =
      await ajouterProgression(
        formations,
        suivis,
        idApprenant
      );

    const quizFinaux = await Quiz.findAll({
      where: {
        typeQuiz: "final",
        numFormation: {
          [Op.in]: numFormations
        }
      }
    });

    const resultat = formationsAvecProgression.map(
      formation => {
        const quizFinal = quizFinaux.find(
          quiz =>
            Number(quiz.numFormation) ===
            Number(formation.numFormation)
        );

        return {
          ...formation,
          quizFinal: quizFinal
            ? quizFinal.toJSON()
            : null
        };
      }
    );

    return res.status(200).json({
      formations: resultat
    });

  } catch (error) {
    console.error("Erreur formations apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des formations."
    });
  }
};

const suivreFormation = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const numFormation = Number(req.params.id);

    if (
      !Number.isInteger(numFormation) ||
      numFormation < 1
    ) {
      return res.status(400).json({
        message: "Identifiant de formation invalide."
      });
    }

    const formation = await Formation.findByPk(
      numFormation
    );

    if (!formation) {
      return res.status(404).json({
        message: "Formation introuvable."
      });
    }

    // ✅ FIX PUBLIER / DEPUBLIER : impossible de s'inscrire a une formation en brouillon
    if (estNonPubliee(formation)) {
      return res.status(403).json({
        message: "Cette formation n'est pas encore publiée.",
        formationNonPubliee: true
      });
    }

    if (estDesactivee(formation)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true
      });
    }

    // ✅ FIX DÉSINSCRIPTION : on cherche même une ancienne inscription désinscrite
    const ancienSuivi = await verifierInscriptionExistante(
      idApprenant,
      numFormation
    );

    if (ancienSuivi && estInscriptionActive(ancienSuivi)) {
      return res.status(200).json({
        message: "Vous êtes déjà inscrit à cette formation.",
        suivi: ancienSuivi
      });
    }

    if (ancienSuivi) {
      // ✅ RÉINSCRIPTION : on réactive l'ancienne ligne.
      // statut et dateFin ne changent pas : terminée reste terminée,
      // en_cours reprend là où il s'était arrêté (SuiviModule jamais effacé).
      await ancienSuivi.update({
        actif: true,
        dateDesinscription: null
      });

      await ancienSuivi.reload();

      return res.status(200).json({
        message: ancienSuivi.statut === "terminee"
          ? "Vous suivez de nouveau cette formation déjà terminée."
          : "Vous suivez de nouveau cette formation, votre progression est conservée.",
        suivi: ancienSuivi,
        reinscription: true
      });
    }

    const suivi = await SuiviFormation.create({
      idApprenant,
      numFormation,
      statut: "en_cours",
      actif: true,
      dateDebut: new Date(),
      dateDesinscription: null
    });

    return res.status(201).json({
      message: "Inscription à la formation réussie.",
      suivi
    });

  } catch (error) {
    console.error("Erreur inscription formation :", error);

    return res.status(500).json({
      message: "Erreur lors de l'inscription à la formation."
    });
  }
};

const obtenirModules = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);

    const inscriptions = await SuiviFormation.findAll({
      // ✅ FIX DÉSINSCRIPTION : modules des inscriptions actives seulement
      where: { idApprenant, actif: true },
      attributes: ["numFormation"]
    });

    const numFormations = inscriptions.map(
      suivi => Number(suivi.numFormation)
    );

    if (!numFormations.length) {
      return res.status(200).json({
        modules: [],
        suivisModules: []
      });
    }

    const [modules, suivisModules] = await Promise.all([
      Module.findAll({
        where: {
          numFormation: {
            [Op.in]: numFormations
          }
        },
        include: [{
          model: Formation,
          as: "formation",
          required: false
        }],
        order: [
          ["numFormation", "ASC"],
          ["ordre", "ASC"]
        ]
      }),

      SuiviModule.findAll({
        where: { idApprenant }
      })
    ]);

    // ✅ FIX PUBLIER / DEPUBLIER : on cache les modules des formations depubliees ou desactivees
    const modulesActifs = modules.filter(m => estVisibleApprenant(m.formation));
    const codesActifs = new Set(modulesActifs.map(m => Number(m.codeModule)));

    const suivisMap = new Map(
      suivisModules.map(suivi => [
        Number(suivi.codeModule),
        suivi
      ])
    );

    const modulesAvecProgression = modulesActifs.map(module => {
      const suivi = suivisMap.get(
        Number(module.codeModule)
      );

      return {
        ...normaliserContenuModule(module),
        suiviModule: suivi ? suivi.toJSON() : null,
        statut: suivi?.statut || "non_commence",
        termine: suivi?.statut === "terminee",
        progression: suivi?.statut === "terminee"
          ? 100
          : suivi?.statut === "en_cours"
            ? 50
            : 0
      };
    });

    return res.status(200).json({
      modules: modulesAvecProgression,
      suivisModules: suivisModules.filter(s => codesActifs.has(Number(s.codeModule)))
    });

  } catch (error) {
    console.error("Erreur modules apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des modules.",
      detail: error.message
    });
  }
};

const commencerModule = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const codeModule = Number(req.params.id);

    if (
      !Number.isInteger(idApprenant) ||
      idApprenant < 1 ||
      !Number.isInteger(codeModule) ||
      codeModule < 1
    ) {
      return res.status(400).json({
        message: "Identifiant de module invalide."
      });
    }

    const module = await Module.findByPk(codeModule);

    if (!module) {
      return res.status(404).json({
        message: "Module introuvable."
      });
    }

    const numFormation = Number(module.numFormation);

    const formationModule = await Formation.findByPk(numFormation);
    // ✅ FIX PUBLIER / DEPUBLIER : module bloque si formation depubliee
    if (estNonPubliee(formationModule)) {
      return res.status(403).json({
        message: "Cette formation n'est pas encore publiée.",
        formationNonPubliee: true
      });
    }
    if (estDesactivee(formationModule)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true
      });
    }

    const inscription = await verifierInscription(
      idApprenant,
      numFormation
    );

    if (!inscription) {
      return res.status(403).json({
        message: "Vous devez vous inscrire à cette formation avant de commencer ses modules."
      });
    }

    // ✅ FIX DÉSINSCRIPTION / RÉVISION : formation terminée = on peut rouvrir
    // les modules pour réviser, au lieu d'être bloqué ou reparti au module 1.
    const formationTerminee = inscription.statut === "terminee";

    let suiviModule = await SuiviModule.findOne({
      where: {
        idApprenant,
        codeModule
      }
    });

    if (!suiviModule && formationTerminee) {
      return res.status(400).json({
        message: "Cette formation est déjà terminée."
      });
    }

    if (!suiviModule) {
      suiviModule = await SuiviModule.create({
        idApprenant,
        codeModule,
        statut: "en_cours",
        dateDebut: new Date(),
        dateFin: null
      });
    }

    const progression = await calculerProgressionFormation(
      idApprenant,
      numFormation
    );

    return res.status(200).json({
      message: "Module ouvert avec succès.",
      module: normaliserContenuModule(module),
      suiviModule,
      progression: progression.progression,
      modulesTermines: progression.modulesTermines,
      totalModules: progression.totalModules,
      prochainModule: progression.prochainModule,
      termine: suiviModule.statut === "terminee"
    });

  } catch (error) {
    console.error("Erreur démarrage module :", error);

    return res.status(500).json({
      message: "Erreur lors du démarrage du module.",
      detail: error.message
    });
  }
};

const terminerModule = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const codeModule = Number(req.params.id);

    if (
      !Number.isInteger(idApprenant) ||
      idApprenant < 1 ||
      !Number.isInteger(codeModule) ||
      codeModule < 1
    ) {
      return res.status(400).json({
        message: "Identifiant de module invalide."
      });
    }

    const module = await Module.findByPk(codeModule);

    if (!module) {
      return res.status(404).json({
        message: "Module introuvable."
      });
    }

    const numFormation = Number(module.numFormation);

    const formationModule = await Formation.findByPk(numFormation);
    // ✅ FIX PUBLIER / DEPUBLIER
    if (estNonPubliee(formationModule)) {
      return res.status(403).json({
        message: "Cette formation n'est pas encore publiée.",
        formationNonPubliee: true
      });
    }
    if (estDesactivee(formationModule)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true
      });
    }

    const inscription = await verifierInscription(
      idApprenant,
      numFormation
    );

    if (!inscription) {
      return res.status(403).json({
        message: "Vous ne suivez pas cette formation."
      });
    }

    if (inscription.statut === "terminee") {
      return res.status(400).json({
        message: "Cette formation est déjà terminée."
      });
    }

    let suiviModule = await SuiviModule.findOne({
      where: {
        idApprenant,
        codeModule
      }
    });

    if (!suiviModule) {
      return res.status(400).json({
        message: "Ouvrez d'abord ce module avant de le terminer."
      });
    }

    if (suiviModule.statut !== "terminee") {
      await suiviModule.update({
        statut: "terminee",
        dateFin: new Date()
      });

      await suiviModule.reload();
    }

    const progression = await calculerProgressionFormation(
      idApprenant,
      numFormation
    );

    const quizFinal = progression.tousModulesTermines
      ? await obtenirQuizFinalFormation(numFormation)
      : null;

    return res.status(200).json({
      message: "Module terminé avec succès.",
      suiviModule,
      codeModule,
      numFormation,
      progression: progression.progression,
      modulesTermines: progression.modulesTermines,
      totalModules: progression.totalModules,
      tousModulesTermines: progression.tousModulesTermines,
      prochainModule: progression.prochainModule,
      dernierModule: progression.tousModulesTermines,
      quizFinalAccessible: progression.tousModulesTermines,
      quizFinalDisponible: Boolean(quizFinal),
      quizFinal: quizFinal
        ? {
            codeQuiz: quizFinal.codeQuiz,
            nomQuiz: quizFinal.nomQuiz
          }
        : null,
      redirect: "/dashboard/apprenant/formations",
      messageFormation: progression.tousModulesTermines
        ? "Félicitations ! Tous les modules sont terminés. Le quiz final est maintenant accessible."
        : "Module validé ! Vous pouvez continuer les autres modules de cette formation."
    });

  } catch (error) {
    console.error("Erreur fin module :", error);

    return res.status(500).json({
      message: "Erreur lors de la validation du module.",
      detail: error.message
    });
  }
};

const obtenirQuiz = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);

    const inscriptions = await SuiviFormation.findAll({
      // ✅ FIX DÉSINSCRIPTION : quiz des inscriptions actives seulement
      where: { idApprenant, actif: true },
      attributes: ["numFormation"]
    });

    const numFormations = inscriptions.map(
      suivi => Number(suivi.numFormation)
    );

    if (!numFormations.length) {
      return res.status(200).json({
        quiz: []
      });
    }

    const modules = await Module.findAll({
      where: {
        numFormation: {
          [Op.in]: numFormations
        }
      },
      include: [{
        model: Formation,
        as: "formation",
        required: false
      }],
      order: [
        ["numFormation", "ASC"],
        ["ordre", "ASC"]
      ]
    });

    const formationsMap = new Map();
    modules.forEach(m => {
      if (m.formation) formationsMap.set(Number(m.numFormation), m.formation);
    });
    const formationsManquantes = numFormations.filter(n => !formationsMap.has(n));
    if (formationsManquantes.length) {
      const f = await Formation.findAll({ where: { numFormation: { [Op.in]: formationsManquantes } } });
      f.forEach(x => formationsMap.set(Number(x.numFormation), x));
    }

    const codesModules = modules.map(
      module => Number(module.codeModule)
    );

    const conditions = [{
      typeQuiz: "final",
      numFormation: {
        [Op.in]: numFormations
      }
    }];

    if (codesModules.length) {
      conditions.push({
        typeQuiz: "module",
        codeModule: {
          [Op.in]: codesModules
        }
      });
    }

    const quizzes = await Quiz.findAll({
      where: {
        [Op.or]: conditions
      },
      order: [["codeQuiz", "ASC"]]
    });

    // ✅ FIX PUBLIER / DEPUBLIER : pas de quiz si formation depubliee ou desactivee
    const quizzesActifs = quizzes.filter(q => estVisibleApprenant(formationsMap.get(Number(q.numFormation))));

    const quizAvecAcces = await Promise.all(
      quizzesActifs.map(async quiz => {
        const donnees = quiz.toJSON();

        if (quiz.typeQuiz === "final") {
          const numFormation = Number(quiz.numFormation);

          const progression =
            await calculerProgressionFormation(
              idApprenant,
              numFormation
            );

          const formation = await Formation.findByPk(
            numFormation
          );

          donnees.type = "final";
          donnees.accessible =
            progression.tousModulesTermines;
          donnees.progressionFormation =
            progression.progression;
          donnees.formation = formation;
          donnees.modules = progression.modules;

        } else if (quiz.typeQuiz === "module") {
          const module = modules.find(
            item =>
              Number(item.codeModule) ===
              Number(quiz.codeModule)
          );

          const suiviModule = module
            ? await SuiviModule.findOne({
                where: {
                  idApprenant,
                  codeModule: module.codeModule
                }
              })
            : null;

          donnees.type = "module";
          donnees.accessible =
            suiviModule?.statut === "terminee";
          donnees.suiviModule = suiviModule;
          donnees.module = module
            ? normaliserContenuModule(module)
            : null;
        }

        donnees.reussi = await quizReussi(
          idApprenant,
          quiz
        );

        return donnees;
      })
    );

    return res.status(200).json({
      quiz: quizAvecAcces
    });

  } catch (error) {
    console.error("Erreur quiz apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des quiz.",
      detail: error.message
    });
  }
};

const obtenirTentatives = async (req, res) => {
  try {
    const tentatives = await TentativeQuiz.findAll({
      where: {
        idApprenant: obtenirIdApprenant(req)
      },
      include: [
        {
          model: Quiz,
          as: "quiz",
          required: false,
          include: [{
            model: Module,
            as: "module",
            required: false,
            include: [{
              model: Formation,
              as: "formation",
              required: false
            }]
          }]
        },
        {
          model: Evaluation,
          as: "evaluation",
          required: false
        }
      ],
      order: [["dateTentative", "DESC"]]
    });

    return res.status(200).json({
      tentatives
    });

  } catch (error) {
    console.error("Erreur tentatives apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des tentatives."
    });
  }
};

const obtenirCertificats = async (req, res) => {
  try {
    const certificats = await Certificat.findAll({
      where: {
        idApprenant: obtenirIdApprenant(req)
      },
      include: [
        {
          model: Formation,
          as: "formation",
          required: false
        },
        {
          model: Utilisateur,
          as: "apprenant",
          required: false,
          attributes: [
            "idUtilisateur",
            "nom",
            "prenom",
            "email"
          ]
        },
        {
          model: Utilisateur,
          as: "formateur",
          required: false,
          attributes: [
            "idUtilisateur",
            "nom",
            "prenom",
            "email"
          ]
        }
      ],
      order: [["dateObtention", "DESC"]]
    });

    return res.status(200).json({
      certificats
    });

  } catch (error) {
    console.error("Erreur certificats apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des certificats."
    });
  }
};

const marquerFormationTerminee = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const numFormation = Number(req.params.id);

    if (
      !Number.isInteger(numFormation) ||
      numFormation < 1
    ) {
      return res.status(400).json({
        message: "Identifiant de formation invalide."
      });
    }

    const formation = await Formation.findByPk(numFormation);
    // ✅ FIX PUBLIER / DEPUBLIER
    if (estNonPubliee(formation)) {
      return res.status(403).json({
        message: "Cette formation n'est pas encore publiée.",
        formationNonPubliee: true
      });
    }
    if (estDesactivee(formation)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true
      });
    }

    const suivi = await verifierInscription(
      idApprenant,
      numFormation
    );

    if (!suivi) {
      return res.status(404).json({
        message: "Vous ne suivez pas cette formation."
      });
    }

    if (suivi.statut === "terminee") {
      return res.status(200).json({
        message: "Cette formation est déjà terminée.",
        suivi
      });
    }

    const progression =
      await calculerProgressionFormation(
        idApprenant,
        numFormation
      );

    if (!progression.tousModulesTermines) {
      return res.status(400).json({
        message: "Tous les modules doivent être terminés avant le quiz final.",
        progression: progression.progression,
        modulesTermines: progression.modulesTermines,
        totalModules: progression.totalModules
      });
    }

    const quizFinal = await obtenirQuizFinalFormation(
      numFormation
    );

    if (!quizFinal) {
      return res.status(404).json({
        message: "Le quiz final de cette formation est introuvable."
      });
    }

    const reussi = await quizReussi(
      idApprenant,
      quizFinal
    );

    if (!reussi) {
      return res.status(400).json({
        message: "Vous devez réussir le quiz final avant de terminer la formation."
      });
    }

    await suivi.update({
      statut: "terminee",
      dateFin: new Date()
    });

    return res.status(200).json({
      message: "Formation terminée avec succès.",
      suivi
    });

  } catch (error) {
    console.error("Erreur fin formation :", error);

    return res.status(500).json({
      message: "Erreur lors de la validation de la formation.",
      detail: error.message
    });
  }
};

const obtenirDashboard = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);

    const utilisateur = await Utilisateur.findOne({
      where: {
        idUtilisateur: idApprenant,
        role: "apprenant"
      },
      attributes: {
        exclude: ["pwd"]
      }
    });

    if (!utilisateur) {
      return res.status(404).json({
        message: "Apprenant introuvable."
      });
    }

    const [
      suivis,
      suivisModules,
      tentatives,
      certificats
    ] = await Promise.all([
      SuiviFormation.findAll({
        // ✅ FIX DÉSINSCRIPTION : dashboard = inscriptions actives seulement
        where: { idApprenant, actif: true },
        order: [["dateDebut", "DESC"]]
      }),

      SuiviModule.findAll({
        where: { idApprenant }
      }),

      TentativeQuiz.findAll({
        where: { idApprenant },
        include: [{
          model: Quiz,
          as: "quiz",
          required: false,
          include: [{
            model: Module,
            as: "module",
            required: false,
            include: [{
              model: Formation,
              as: "formation",
              required: false
            }]
          }]
        }],
        order: [["dateTentative", "DESC"]]
      }),

      Certificat.findAll({
        where: { idApprenant },
        include: [
          {
            model: Formation,
            as: "formation",
            required: false
          },
          {
            model: Utilisateur,
            as: "apprenant",
            required: false,
            attributes: [
              "idUtilisateur",
              "nom",
              "prenom",
              "email"
            ]
          },
          {
            model: Utilisateur,
            as: "formateur",
            required: false,
            attributes: [
              "idUtilisateur",
              "nom",
              "prenom",
              "email"
            ]
          }
        ],
        order: [["dateObtention", "DESC"]]
      })
    ]);

    const numFormations = suivis.map(
      suivi => Number(suivi.numFormation)
    );

    let formations = [];

    if (numFormations.length) {
      formations = await Formation.findAll({
        where: {
          numFormation: {
            [Op.in]: numFormations
          },
          // ✅ FIX PUBLIER / DEPUBLIER : dashboard apprenant ne montre pas les depubliees
          actif: true,
          publie: true
        },
        include: [{
          model: Module,
          as: "modules",
          include: [{
            model: Quiz,
            as: "quizzes",
            required: false
          }]
        }],
        order: [
          ["dateDebut", "DESC"],
          [
            { model: Module, as: "modules" },
            "ordre",
            "ASC"
          ]
        ]
      });
    }

    const formationsAvecProgression =
      await ajouterProgression(
        formations,
        suivis,
        idApprenant
      );

    // ✅ FIX PUBLIER / DEPUBLIER : on considere aussi les non-publiees comme cachees
    const numDesactivees = new Set(
      formationsAvecProgression.filter(f => !estVisibleApprenant(f)).map(f => Number(f.numFormation))
    );

    const modules = formationsAvecProgression.flatMap(
      formation =>
        (formation.modules || []).map(module => ({
          ...module,
          formation: {
            numFormation: formation.numFormation,
            titre: formation.titre
          }
        }))
    );

    const quizModules = modules.flatMap(module =>
      (module.quizzes || [])
        .filter(quiz => quiz.typeQuiz === "module" && !numDesactivees.has(Number(module.formation?.numFormation)))
        .map(quiz => ({
          ...quiz,
          type: "module",
          accessible: module.statut === "terminee",
          module: {
            codeModule: module.codeModule,
            titreModule: module.titreModule,
            formation: module.formation
          }
        }))
    );

    const quizFinaux = numFormations.length
      ? await Quiz.findAll({
          where: {
            typeQuiz: "final",
            numFormation: {
              [Op.in]: numFormations
            }
          },
          order: [["codeQuiz", "ASC"]]
        })
      : [];

    const quizFinauxAvecAcces = await Promise.all(
      quizFinaux
        .filter(q => !numDesactivees.has(Number(q.numFormation)))
        .map(async quiz => {
          const progression =
            await calculerProgressionFormation(
              idApprenant,
              Number(quiz.numFormation)
            );

          const formation =
            formationsAvecProgression.find(
              item =>
                Number(item.numFormation) ===
                Number(quiz.numFormation)
            ) || null;

          return {
            ...quiz.toJSON(),
            type: "final",
            accessible: progression.tousModulesTermines,
            progressionFormation: progression.progression,
            formation
          };
        })
    );

    const quiz = [
      ...quizModules,
      ...quizFinauxAvecAcces
    ];

    const tentativesTerminees = tentatives.filter(
      tentative => tentative.statut === "terminee"
    );

    const reussites = tentativesTerminees.filter(
      tentative => {
        const seuil = Number(
          tentative.quiz?.seuilReussite
        );

        const score = Number(tentative.score);

        return (
          Number.isFinite(seuil) &&
          Number.isFinite(score) &&
          score >= seuil
        );
      }
    );

    const certificatsValides = certificats.filter(
      certificat =>
        certificat.statutCertificat === "validee"
    );

    const formationsTerminees = suivis.filter(
      suivi => suivi.statut === "terminee"
    );

    const modulesTermines = suivisModules.filter(
      suivi => suivi.statut === "terminee"
    );

    return res.status(200).json({
      message: "Dashboard apprenant récupéré avec succès.",

      utilisateur,

      statistiques: {
        nombreFormations: formations.length,
        formationsTerminees: formationsTerminees.length,
        nombreModules: modules.length,
        modulesTermines: modulesTermines.length,
        nombreQuiz: quiz.length,
        nombreTentatives: tentatives.length,
        tentativesTerminees: tentativesTerminees.length,
        nombreReussites: reussites.length,
        nombreCertificats: certificatsValides.length
      },

      formations: formationsAvecProgression,
      modules,
      quiz,
      tentatives,
      certificats,
      suivisModules
    });

  } catch (error) {
    console.error("Erreur dashboard apprenant :", error);

    return res.status(500).json({
      message: "Erreur lors du chargement du dashboard.",
      detail: error.message
    });
  }
};

const arreterSuivreFormation = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const numFormation = Number(req.params.id);

    if (
      !Number.isInteger(numFormation) ||
      numFormation < 1
    ) {
      return res.status(400).json({
        message: "Identifiant de formation invalide."
      });
    }

    const suivi = await verifierInscription(
      idApprenant,
      numFormation
    );

    if (!suivi) {
      return res.status(404).json({
        message: "Vous ne suivez pas cette formation."
      });
    }

    // ✅ FIX DÉSINSCRIPTION : on n'efface PLUS rien.
    // Avant : SuiviModule.destroy + suivi.destroy = progression perdue,
    // réinscription repartait au module 1 même si formation terminée.
    // Maintenant : actif = false, statut/dateFin/SuiviModule conservés.
    // Réinscrire réactive cette même ligne (voir suivreFormation).
    await suivi.update({
      actif: false,
      dateDesinscription: new Date()
    });

    await suivi.reload();

    return res.status(200).json({
      message: "Vous avez arrêté de suivre cette formation. Votre progression est conservée si vous vous réinscrivez.",
      suivi
    });

  } catch (error) {
    console.error("Erreur désinscription formation :", error);

    return res.status(500).json({
      message: "Impossible d'arrêter de suivre cette formation.",
      detail: error.message
    });
  }
};

module.exports = {
  obtenirProfil,
  obtenirCatalogueFormations,
  obtenirFormations,
  suivreFormation,
  arreterSuivreFormation,
  commencerModule,
  terminerModule,
  marquerFormationTerminee,
  obtenirModules,
  obtenirQuiz,
  obtenirTentatives,
  obtenirCertificats,
  obtenirDashboard
};