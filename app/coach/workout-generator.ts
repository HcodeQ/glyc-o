// Générateur de programme d'entraînement simulé
export function generateWorkoutPlan(userData: any) {
  // Déterminer le niveau d'intensité en fonction du niveau de forme
  const intensityMap: Record<string, string> = {
    debutant: "Faible à modérée",
    intermediaire: "Modérée",
    avance: "Modérée à élevée",
  }

  const intensity = intensityMap[userData.fitnessLevel] || "Modérée"

  // Déterminer la durée des séances en fonction du niveau
  const durationMap: Record<string, string> = {
    debutant: "30-40 minutes",
    intermediaire: "45-60 minutes",
    avance: "60-75 minutes",
  }

  const duration = durationMap[userData.fitnessLevel] || "45-60 minutes"

  // Créer un plan de base
  const workoutPlan = {
    targetedGoals: getTargetedGoals(userData),
    frequency: `${userData.workoutDays} jours par semaine`,
    duration: duration,
    diabetesRecommendations: getDiabetesRecommendations(),
    workouts: generateWorkouts(userData),
  }

  return workoutPlan
}

function getTargetedGoals(userData: any) {
  const goals = userData.fitnessGoals.toLowerCase()

  if (goals.includes("poids") || goals.includes("maigrir")) {
    return "Perte de poids, amélioration de la sensibilité à l'insuline et stabilisation de la glycémie."
  } else if (goals.includes("muscle") || goals.includes("force")) {
    return "Renforcement musculaire, amélioration du métabolisme et meilleure gestion de la glycémie."
  } else if (goals.includes("endurance") || goals.includes("cardio")) {
    return "Amélioration de l'endurance cardiovasculaire, réduction des risques cardiovasculaires et meilleure utilisation du glucose."
  } else {
    return "Amélioration générale de la condition physique, meilleure gestion du diabète et réduction des risques de complications."
  }
}

function getDiabetesRecommendations() {
  return "Surveillez votre glycémie avant, pendant et après l'exercice. Ayez toujours une source de glucides rapides à portée de main. Restez bien hydraté et ajustez votre programme si votre glycémie est trop basse (<0.7 g/L) ou trop élevée (>2.5 g/L). Consultez votre médecin avant de commencer ce programme."
}

function generateWorkouts(userData: any) {
  const workoutDays = Number.parseInt(userData.workoutDays) || 3
  const workouts = []

  // Déterminer le type de programme en fonction des objectifs
  const goals = userData.fitnessGoals.toLowerCase()
  let programType = "balanced"

  if (goals.includes("poids") || goals.includes("maigrir")) {
    programType = "weightLoss"
  } else if (goals.includes("muscle") || goals.includes("force")) {
    programType = "strength"
  } else if (goals.includes("endurance") || goals.includes("cardio")) {
    programType = "cardio"
  }

  // Générer les séances d'entraînement
  for (let i = 0; i < workoutDays; i++) {
    let workout

    switch (programType) {
      case "weightLoss":
        workout = generateWeightLossWorkout(i, userData)
        break
      case "strength":
        workout = generateStrengthWorkout(i, userData)
        break
      case "cardio":
        workout = generateCardioWorkout(i, userData)
        break
      default:
        workout = generateBalancedWorkout(i, userData)
    }

    workouts.push(workout)
  }

  return workouts
}

function generateWeightLossWorkout(day: number, userData: any) {
  const workouts = [
    {
      title: "Circuit Training Complet",
      description: "Entraînement en circuit pour maximiser la dépense calorique",
      duration: "45 minutes",
      intensity: "Modérée à élevée",
      glucoseImpact: "Modéré",
      warmup:
        "5 minutes de marche rapide ou jogging léger, suivis de rotations articulaires et d'étirements dynamiques.",
      cooldown: "5 minutes d'étirements statiques ciblant les principaux groupes musculaires travaillés.",
      diabetesTips:
        "Ce type d'entraînement peut réduire significativement votre glycémie. Surveillez vos niveaux et ayez une collation à portée de main. Réduisez l'intensité si vous ressentez des symptômes d'hypoglycémie.",
      exercises: [
        {
          name: "Squats avec poids de corps",
          category: "force",
          description: "Debout, pieds écartés à largeur d'épaules, descendez comme pour vous asseoir, puis remontez.",
          sets: "3",
          reps: "15",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Gardez le dos droit et les genoux alignés avec les orteils.",
          diabetesAdaptation:
            "Prenez plus de repos si nécessaire pour stabiliser votre respiration et votre rythme cardiaque.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Squats",
        },
        {
          name: "Pompes modifiées",
          category: "force",
          description:
            "En position de planche, pliez les coudes pour descendre la poitrine vers le sol, puis remontez.",
          sets: "3",
          reps: "10-12",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Adaptez en faisant les pompes sur les genoux si nécessaire.",
          diabetesAdaptation: "Évitez de retenir votre respiration pendant l'effort.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Pompes+modifiées",
        },
        {
          name: "Marche rapide ou jogging léger",
          category: "cardio",
          description: "Période de cardio à intensité modérée.",
          sets: "1",
          reps: "5 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Maintenez un rythme où vous pouvez encore parler, mais pas chanter.",
          diabetesAdaptation:
            "Excellent pour la sensibilité à l'insuline. Surveillez votre glycémie après cette activité.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+rapide",
        },
        {
          name: "Fentes alternées",
          category: "force",
          description: "Faites un pas en avant avec une jambe, pliez les genoux à 90°, puis revenez et alternez.",
          sets: "3",
          reps: "12 (6 par jambe)",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Gardez le torse droit et les genoux au-dessus des chevilles.",
          diabetesAdaptation: "Prenez appui sur un mur ou une chaise si vous avez des problèmes d'équilibre.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Fentes+alternées",
        },
        {
          name: "Planche",
          category: "force",
          description: "Maintenez une position de planche sur les avant-bras, corps aligné.",
          sets: "3",
          reps: "30 secondes",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Engagez les abdominaux et ne laissez pas le bassin s'affaisser.",
          diabetesAdaptation: "Respirez normalement pendant l'exercice pour éviter les pics de tension.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Planche",
        },
      ],
    },
    {
      title: "Cardio et Core",
      description: "Entraînement ciblant le cardio et les muscles profonds",
      duration: "40 minutes",
      intensity: "Modérée",
      glucoseImpact: "Modéré à élevé",
      warmup: "5 minutes de vélo stationnaire à faible résistance ou de marche rapide, suivis d'étirements dynamiques.",
      cooldown: "5 minutes d'étirements statiques ciblant particulièrement les abdominaux et le bas du dos.",
      diabetesTips:
        "Les exercices cardio peuvent faire baisser rapidement votre glycémie. Prévoyez une collation avant l'entraînement si votre glycémie est inférieure à 1.0 g/L.",
      exercises: [
        {
          name: "Marche rapide en intervalles",
          category: "cardio",
          description: "Alternez entre marche rapide (30 sec) et marche normale (30 sec).",
          sets: "1",
          reps: "10 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Augmentez la vitesse progressivement pour éviter les blessures.",
          diabetesAdaptation:
            "Excellent exercice pour améliorer la sensibilité à l'insuline. Surveillez vos signes de fatigue.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+en+intervalles",
        },
        {
          name: "Crunchs",
          category: "force",
          description: "Allongé sur le dos, genoux pliés, soulevez les épaules du sol en contractant les abdominaux.",
          sets: "3",
          reps: "15",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Concentrez-vous sur la contraction abdominale plutôt que sur l'amplitude du mouvement.",
          diabetesAdaptation: "Évitez de retenir votre respiration pendant l'effort.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Crunchs",
        },
        {
          name: "Mountain climbers",
          category: "cardio",
          description: "En position de planche, ramenez alternativement les genoux vers la poitrine.",
          sets: "3",
          reps: "30 secondes",
          rest: "30 secondes",
          intensity: "Modérée à élevée",
          tips: "Gardez les hanches basses et maintenez un rythme régulier.",
          diabetesAdaptation: "Prenez plus de repos si vous ressentez des étourdissements.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Mountain+climbers",
        },
        {
          name: "Superman",
          category: "force",
          description: "Allongé sur le ventre, soulevez simultanément bras et jambes du sol.",
          sets: "3",
          reps: "12",
          rest: "30 secondes",
          intensity: "Faible à modérée",
          tips: "Concentrez-vous sur l'extension du dos plutôt que sur la hauteur.",
          diabetesAdaptation: "Excellent pour renforcer le dos sans impact sur la glycémie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Superman",
        },
        {
          name: "Marche nordique ou marche avec bâtons",
          category: "cardio",
          description: "Marche dynamique en utilisant des bâtons pour engager le haut du corps.",
          sets: "1",
          reps: "10 minutes",
          rest: "Aucun",
          intensity: "Modérée",
          tips: "Utilisez les bâtons pour propulser votre corps vers l'avant.",
          diabetesAdaptation: "Activité complète à faible impact, idéale pour les personnes diabétiques.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+nordique",
        },
      ],
    },
    {
      title: "Entraînement par intervalles",
      description: "Alternance d'exercices intenses et de récupération active",
      duration: "35 minutes",
      intensity: "Modérée à élevée",
      glucoseImpact: "Élevé",
      warmup: "5 minutes d'exercices cardio légers (marche, vélo doux) suivis d'étirements dynamiques.",
      cooldown: "5-10 minutes d'étirements complets et de respiration profonde.",
      diabetesTips:
        "Ce type d'entraînement peut avoir un impact significatif sur votre glycémie jusqu'à 24h après. Surveillez vos niveaux et ajustez votre alimentation en conséquence.",
      exercises: [
        {
          name: "Burpees modifiés",
          category: "cardio",
          description: "Version adaptée: squat, position de planche, retour en squat, légère extension.",
          sets: "4",
          reps: "30 secondes",
          rest: "60 secondes",
          intensity: "Élevée",
          tips: "Adaptez en supprimant le saut si nécessaire.",
          diabetesAdaptation:
            "Exercice intense - vérifiez votre glycémie avant et surveillez les signes d'hypoglycémie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Burpees+modifiés",
        },
        {
          name: "Marche rapide en côte",
          category: "cardio",
          description: "Marche à rythme soutenu sur une pente ou sur tapis incliné.",
          sets: "3",
          reps: "2 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Gardez le dos droit et utilisez vos bras pour vous propulser.",
          diabetesAdaptation: "Excellent pour la sensibilité à l'insuline sans impact articulaire excessif.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+en+côte",
        },
        {
          name: "Jumping jacks modifiés",
          category: "cardio",
          description: "Version à faible impact: alternez les pas latéraux sans sauter.",
          sets: "3",
          reps: "45 secondes",
          rest: "45 secondes",
          intensity: "Modérée",
          tips: "Concentrez-vous sur la coordination et la respiration régulière.",
          diabetesAdaptation: "Bon exercice pour améliorer la circulation sans stress excessif.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Jumping+jacks+modifiés",
        },
        {
          name: "Vélo stationnaire",
          category: "cardio",
          description: "Pédalage à intensité variable.",
          sets: "3",
          reps: "3 minutes",
          rest: "1 minute",
          intensity: "Modérée à élevée",
          tips: "Alternez 20 secondes d'effort plus intense avec 40 secondes de récupération active.",
          diabetesAdaptation:
            "Exercice à faible impact idéal pour les personnes diabétiques. Surveillez votre glycémie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Vélo+stationnaire",
        },
        {
          name: "Étirements actifs",
          category: "mobilité",
          description: "Série d'étirements dynamiques pour améliorer la mobilité.",
          sets: "1",
          reps: "5 minutes",
          rest: "Aucun",
          intensity: "Faible",
          tips: "Respirez profondément pendant les étirements.",
          diabetesAdaptation: "Aide à réduire le stress et à améliorer la circulation sanguine.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Étirements+actifs",
        },
      ],
    },
  ]

  return workouts[day % workouts.length]
}

function generateStrengthWorkout(day: number, userData: any) {
  const workouts = [
    {
      title: "Renforcement du haut du corps",
      description: "Entraînement ciblant les muscles du haut du corps",
      duration: "50 minutes",
      intensity: "Modérée à élevée",
      glucoseImpact: "Modéré",
      warmup: "5 minutes de cardio léger suivi de rotations articulaires des épaules, coudes et poignets.",
      cooldown: "5 minutes d'étirements ciblant les pectoraux, dos et bras.",
      diabetesTips:
        "L'entraînement en force peut temporairement augmenter votre glycémie, mais l'améliore à long terme. Surveillez vos niveaux après l'entraînement.",
      exercises: [
        {
          name: "Pompes adaptées",
          category: "force",
          description: "Version adaptée au niveau: contre un mur, sur les genoux ou classiques.",
          sets: "3",
          reps: "10-12",
          rest: "60 secondes",
          intensity: "Modérée",
          tips: "Descendez lentement et remontez en expirant.",
          diabetesAdaptation: "Commencez par la version la plus facile et progressez graduellement.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Pompes+adaptées",
        },
        {
          name: "Rowing avec élastique",
          category: "force",
          description: "Tirez un élastique de fitness vers votre abdomen en serrant les omoplates.",
          sets: "3",
          reps: "12-15",
          rest: "45 secondes",
          intensity: "Modérée",
          tips: "Gardez le dos droit et les coudes près du corps.",
          diabetesAdaptation: "Excellent exercice pour améliorer la posture sans impact glycémique majeur.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Rowing+élastique",
        },
        {
          name: "Élévations latérales avec bouteilles d'eau",
          category: "force",
          description: "Soulevez les bras sur les côtés jusqu'à hauteur d'épaules avec des poids légers.",
          sets: "3",
          reps: "12",
          rest: "45 secondes",
          intensity: "Faible à modérée",
          tips: "Gardez un léger pli dans les coudes pour protéger les articulations.",
          diabetesAdaptation: "Utilisez des bouteilles d'eau comme poids adaptables.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Élévations+latérales",
        },
        {
          name: "Dips sur chaise",
          category: "force",
          description: "Mains sur une chaise stable, descendez en pliant les coudes puis remontez.",
          sets: "3",
          reps: "10",
          rest: "60 secondes",
          intensity: "Modérée à élevée",
          tips: "Gardez les épaules basses et les coudes près du corps.",
          diabetesAdaptation: "Gardez les pieds au sol pour réduire l'intensité si nécessaire.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Dips+sur+chaise",
        },
        {
          name: "Curl biceps avec élastique",
          category: "force",
          description: "Debout sur un élastique, tirez vers les épaules en pliant les coudes.",
          sets: "3",
          reps: "12-15",
          rest: "45 secondes",
          intensity: "Modérée",
          tips: "Gardez les coudes près du corps et contractez les biceps au sommet.",
          diabetesAdaptation: "Exercice à faible impact cardiovasculaire, idéal pour maintenir une glycémie stable.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Curl+biceps+élastique",
        },
      ],
    },
    {
      title: "Renforcement du bas du corps",
      description: "Entraînement ciblant les muscles des jambes et fessiers",
      duration: "45 minutes",
      intensity: "Modérée à élevée",
      glucoseImpact: "Modéré à élevé",
      warmup: "5 minutes de marche ou vélo léger, suivis de mobilisation des hanches, genoux et chevilles.",
      cooldown: "5-10 minutes d'étirements ciblant quadriceps, ischio-jambiers et mollets.",
      diabetesTips:
        "Les exercices du bas du corps utilisent de grands groupes musculaires et peuvent significativement améliorer l'absorption du glucose. Surveillez votre glycémie pendant les heures suivant l'entraînement.",
      exercises: [
        {
          name: "Squats avec chaise",
          category: "force",
          description:
            "Descendez comme pour vous asseoir sur une chaise, puis remontez sans vous asseoir complètement.",
          sets: "3",
          reps: "12-15",
          rest: "60 secondes",
          intensity: "Modérée",
          tips: "Gardez le poids dans les talons et les genoux alignés avec les orteils.",
          diabetesAdaptation: "Utilisez la chaise comme support de sécurité.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Squats+avec+chaise",
        },
        {
          name: "Fentes statiques",
          category: "force",
          description: "En position de fente, pliez les genoux pour descendre, puis remontez.",
          sets: "3",
          reps: "10 par jambe",
          rest: "45 secondes",
          intensity: "Modérée à élevée",
          tips: "Gardez le torse droit et le genou avant au-dessus de la cheville.",
          diabetesAdaptation: "Prenez appui sur un mur ou une chaise si nécessaire pour l'équilibre.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Fentes+statiques",
        },
        {
          name: "Pont fessier",
          category: "force",
          description: "Allongé sur le dos, pieds au sol, soulevez les hanches en contractant les fessiers.",
          sets: "3",
          reps: "15",
          rest: "30 secondes",
          intensity: "Faible à modérée",
          tips: "Serrez les fessiers au sommet du mouvement.",
          diabetesAdaptation: "Exercice doux excellent pour améliorer la circulation dans les jambes.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Pont+fessier",
        },
        {
          name: "Extensions de mollets",
          category: "force",
          description: "Debout, montez sur la pointe des pieds puis redescendez lentement.",
          sets: "3",
          reps: "20",
          rest: "30 secondes",
          intensity: "Faible à modérée",
          tips: "Utilisez un support pour l'équilibre si nécessaire.",
          diabetesAdaptation:
            "Excellent pour améliorer la circulation dans les jambes, important pour les diabétiques.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Extensions+mollets",
        },
        {
          name: "Marche avec résistance",
          category: "cardio",
          description: "Marche à rythme modéré avec élastique autour des chevilles.",
          sets: "2",
          reps: "3 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Faites des pas légèrement plus larges que la normale pour sentir la résistance.",
          diabetesAdaptation: "Combine renforcement et cardio léger pour un bon équilibre glycémique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+avec+résistance",
        },
      ],
    },
    {
      title: "Renforcement du core et équilibre",
      description: "Entraînement ciblant les muscles profonds et l'équilibre",
      duration: "40 minutes",
      intensity: "Modérée",
      glucoseImpact: "Faible à modéré",
      warmup: "5 minutes de mobilisation articulaire complète et respiration profonde.",
      cooldown: "5 minutes d'étirements doux ciblant le dos et les abdominaux.",
      diabetesTips:
        "Ces exercices sont généralement bien tolérés et ont un impact modéré sur la glycémie. Ils sont excellents pour améliorer la stabilité et réduire les risques de chute.",
      exercises: [
        {
          name: "Planche modifiée",
          category: "force",
          description: "Maintenez une position de planche sur les genoux ou les avant-bras.",
          sets: "3",
          reps: "30 secondes",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Gardez le corps aligné et les abdominaux engagés.",
          diabetesAdaptation: "Commencez par de courtes durées et augmentez progressivement.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Planche+modifiée",
        },
        {
          name: "Bird-dog",
          category: "force",
          description: "À quatre pattes, étendez le bras droit et la jambe gauche, puis alternez.",
          sets: "3",
          reps: "10 de chaque côté",
          rest: "30 secondes",
          intensity: "Faible à modérée",
          tips: "Gardez le dos neutre et les abdominaux engagés.",
          diabetesAdaptation: "Excellent pour la stabilité du tronc sans impact sur la glycémie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Bird-dog",
        },
        {
          name: "Dead bug",
          category: "force",
          description: "Sur le dos, bras et jambes en l'air, abaissez un bras et la jambe opposée.",
          sets: "3",
          reps: "12 (6 de chaque côté)",
          rest: "30 secondes",
          intensity: "Faible à modérée",
          tips: "Gardez le bas du dos plaqué au sol pendant tout l'exercice.",
          diabetesAdaptation: "Exercice doux excellent pour renforcer les abdominaux profonds.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Dead+bug",
        },
        {
          name: "Équilibre sur une jambe",
          category: "équilibre",
          description: "Tenez-vous sur une jambe pendant 20-30 secondes, puis changez.",
          sets: "3",
          reps: "30 secondes par jambe",
          rest: "15 secondes",
          intensity: "Faible",
          tips: "Utilisez un point fixe pour vous aider à garder l'équilibre.",
          diabetesAdaptation: "Améliore la proprioception, important pour les diabétiques ayant une neuropathie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Équilibre+une+jambe",
        },
        {
          name: "Rotations du tronc assises",
          category: "force",
          description: "Assis sur une chaise, tournez le haut du corps d'un côté puis de l'autre.",
          sets: "3",
          reps: "10 de chaque côté",
          rest: "30 secondes",
          intensity: "Faible",
          tips: "Tournez depuis la taille et gardez le dos droit.",
          diabetesAdaptation: "Exercice doux qui peut être fait même les jours de glycémie instable.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Rotations+tronc",
        },
      ],
    },
  ]

  return workouts[day % workouts.length]
}

function generateCardioWorkout(day: number, userData: any) {
  const workouts = [
    {
      title: "Cardio à faible impact",
      description: "Entraînement cardiovasculaire doux pour améliorer l'endurance",
      duration: "40 minutes",
      intensity: "Faible à modérée",
      glucoseImpact: "Modéré",
      warmup: "5 minutes de marche lente et d'étirements dynamiques légers.",
      cooldown: "5 minutes de marche lente et d'étirements statiques.",
      diabetesTips:
        "Le cardio à faible impact est idéal pour les débutants diabétiques. Surveillez votre glycémie avant et après, et ayez une collation à portée de main.",
      exercises: [
        {
          name: "Marche rythmée",
          category: "cardio",
          description: "Marche à un rythme soutenu mais confortable.",
          sets: "1",
          reps: "15 minutes",
          rest: "2 minutes",
          intensity: "Faible à modérée",
          tips: "Balancez naturellement les bras et maintenez une bonne posture.",
          diabetesAdaptation: "Excellente activité de base pour les diabétiques, avec impact glycémique prévisible.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+rythmée",
        },
        {
          name: "Vélo stationnaire",
          category: "cardio",
          description: "Pédalage à résistance légère.",
          sets: "1",
          reps: "10 minutes",
          rest: "2 minutes",
          intensity: "Modérée",
          tips: "Maintenez une cadence régulière sans forcer.",
          diabetesAdaptation: "Activité à faible impact articulaire, idéale pour les personnes en surpoids.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Vélo+stationnaire",
        },
        {
          name: "Step sur place",
          category: "cardio",
          description: "Montez et descendez d'une marche ou simulez le mouvement sur place.",
          sets: "3",
          reps: "3 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Commencez lentement et augmentez progressivement le rythme.",
          diabetesAdaptation: "Surveillez votre équilibre, surtout si vous avez une neuropathie périphérique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Step+sur+place",
        },
        {
          name: "Natation ou aquagym",
          category: "cardio",
          description: "Exercices dans l'eau à intensité modérée.",
          sets: "1",
          reps: "15 minutes",
          rest: "Au besoin",
          intensity: "Modérée",
          tips: "L'eau offre résistance et soutien, idéal pour les articulations sensibles.",
          diabetesAdaptation: "Excellente activité à faible impact pour les diabétiques avec complications.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Natation",
        },
      ],
    },
    {
      title: "Cardio par intervalles doux",
      description: "Alternance de périodes d'effort modéré et de récupération",
      duration: "35 minutes",
      intensity: "Modérée",
      glucoseImpact: "Modéré à élevé",
      warmup: "5 minutes d'échauffement progressif avec mobilisation articulaire.",
      cooldown: "5 minutes de marche lente et d'étirements complets.",
      diabetesTips:
        "Les intervalles, même doux, peuvent avoir un impact significatif sur votre glycémie. Commencez avec des intervalles courts et surveillez votre réponse.",
      exercises: [
        {
          name: "Marche avec intervalles",
          category: "cardio",
          description: "Alternez 1 minute de marche rapide avec 2 minutes de marche normale.",
          sets: "1",
          reps: "15 minutes",
          rest: "2 minutes",
          intensity: "Modérée",
          tips: "Augmentez le rythme progressivement pendant les intervalles rapides.",
          diabetesAdaptation: "Excellente introduction aux intervalles pour les diabétiques.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+intervalles",
        },
        {
          name: "Vélo stationnaire avec intervalles",
          category: "cardio",
          description: "Alternez 30 secondes de pédalage plus rapide avec 90 secondes de pédalage normal.",
          sets: "1",
          reps: "10 minutes",
          rest: "2 minutes",
          intensity: "Modérée",
          tips: "Augmentez légèrement la résistance pendant les intervalles rapides.",
          diabetesAdaptation: "Surveillez votre fréquence cardiaque et votre respiration.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Vélo+intervalles",
        },
        {
          name: "Exercices de mobilité active",
          category: "mobilité",
          description: "Série de mouvements fluides engageant tout le corps.",
          sets: "1",
          reps: "5 minutes",
          rest: "Aucun",
          intensity: "Faible",
          tips: "Concentrez-vous sur l'amplitude des mouvements et la respiration.",
          diabetesAdaptation: "Aide à améliorer la circulation et la mobilité articulaire.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Mobilité+active",
        },
        {
          name: "Marche nordique",
          category: "cardio",
          description: "Marche avec bâtons spéciaux engageant le haut du corps.",
          sets: "1",
          reps: "10 minutes",
          rest: "Au besoin",
          intensity: "Modérée",
          tips: "Utilisez les bâtons pour propulser votre corps vers l'avant.",
          diabetesAdaptation: "Engage plus de muscles que la marche simple, améliorant l'utilisation du glucose.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+nordique",
        },
      ],
    },
    {
      title: "Cardio-mobilité combinés",
      description: "Entraînement combinant cardio léger et exercices de mobilité",
      duration: "40 minutes",
      intensity: "Faible à modérée",
      glucoseImpact: "Faible à modéré",
      warmup: "5 minutes de mouvements articulaires doux et respiration profonde.",
      cooldown: "5 minutes d'étirements statiques et de relaxation.",
      diabetesTips:
        "Cette combinaison d'exercices est particulièrement bénéfique pour améliorer la circulation et réduire les complications liées au diabète.",
      exercises: [
        {
          name: "Tai Chi ou mouvements fluides",
          category: "mobilité",
          description: "Série de mouvements lents et contrôlés inspirés du Tai Chi.",
          sets: "1",
          reps: "10 minutes",
          rest: "1 minute",
          intensity: "Faible",
          tips: "Concentrez-vous sur la fluidité des mouvements et la respiration.",
          diabetesAdaptation: "Excellent pour réduire le stress et améliorer l'équilibre glycémique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Tai+Chi",
        },
        {
          name: "Marche avec mouvements de bras",
          category: "cardio",
          description: "Marche en ajoutant des mouvements amples des bras.",
          sets: "1",
          reps: "10 minutes",
          rest: "1 minute",
          intensity: "Faible à modérée",
          tips: "Coordonnez la respiration avec les mouvements des bras.",
          diabetesAdaptation: "Améliore la circulation dans les membres supérieurs et inférieurs.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+bras",
        },
        {
          name: "Étirements dynamiques",
          category: "mobilité",
          description: "Série d'étirements avec mouvement contrôlé.",
          sets: "1",
          reps: "5 minutes",
          rest: "Aucun",
          intensity: "Faible",
          tips: "Maintenez chaque position 2-3 secondes avant de changer.",
          diabetesAdaptation: "Aide à prévenir la raideur articulaire souvent associée au diabète.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Étirements+dynamiques",
        },
        {
          name: "Exercices d'équilibre",
          category: "équilibre",
          description: "Série d'exercices ciblant l'équilibre et la proprioception.",
          sets: "1",
          reps: "5 minutes",
          rest: "Au besoin",
          intensity: "Faible",
          tips: "Utilisez un support stable si nécessaire pour éviter les chutes.",
          diabetesAdaptation: "Crucial pour les diabétiques ayant une neuropathie périphérique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Exercices+équilibre",
        },
        {
          name: "Natation ou aquagym",
          category: "cardio",
          description: "Exercices dans l'eau à intensité modérée.",
          sets: "1",
          reps: "10 minutes",
          rest: "Au besoin",
          intensity: "Modérée",
          tips: "L'eau offre résistance et soutien, idéal pour les articulations sensibles.",
          diabetesAdaptation: "Excellente activité à faible impact pour les diabétiques avec complications.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Aquagym",
        },
      ],
    },
  ]

  return workouts[day % workouts.length]
}

function generateBalancedWorkout(day: number, userData: any) {
  const workouts = [
    {
      title: "Entraînement complet équilibré",
      description: "Combinaison de cardio, force et mobilité",
      duration: "45 minutes",
      intensity: "Modérée",
      glucoseImpact: "Modéré",
      warmup: "5 minutes de cardio léger et mobilisation articulaire complète.",
      cooldown: "5 minutes d'étirements statiques ciblant tout le corps.",
      diabetesTips:
        "Ce type d'entraînement équilibré est idéal pour les diabétiques, offrant des bénéfices cardiovasculaires et musculaires avec un impact glycémique modéré.",
      exercises: [
        {
          name: "Marche rapide ou jogging léger",
          category: "cardio",
          description: "Cardio à intensité modérée pour commencer.",
          sets: "1",
          reps: "10 minutes",
          rest: "1 minute",
          intensity: "Modérée",
          tips: "Maintenez un rythme où vous pouvez encore parler.",
          diabetesAdaptation: "Excellent pour améliorer la sensibilité à l'insuline.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+rapide",
        },
        {
          name: "Squats avec chaise",
          category: "force",
          description: "Descendez comme pour vous asseoir sur une chaise, puis remontez.",
          sets: "2",
          reps: "12",
          rest: "45 secondes",
          intensity: "Modérée",
          tips: "Gardez le dos droit et les genoux alignés avec les orteils.",
          diabetesAdaptation: "Utilisez la chaise comme support de sécurité.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Squats+chaise",
        },
        {
          name: "Pompes modifiées",
          category: "force",
          description: "Pompes contre un mur, sur les genoux ou classiques selon votre niveau.",
          sets: "2",
          reps: "10",
          rest: "45 secondes",
          intensity: "Modérée",
          tips: "Gardez le corps aligné pendant tout le mouvement.",
          diabetesAdaptation: "Choisissez la version adaptée à votre niveau.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Pompes+modifiées",
        },
        {
          name: "Étirements dynamiques",
          category: "mobilité",
          description: "Série d'étirements avec mouvement contrôlé.",
          sets: "1",
          reps: "5 minutes",
          rest: "Aucun",
          intensity: "Faible",
          tips: "Respirez profondément pendant les étirements.",
          diabetesAdaptation: "Aide à améliorer la circulation et réduire la raideur.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Étirements+dynamiques",
        },
        {
          name: "Planche modifiée",
          category: "force",
          description: "Maintenez une position de planche adaptée à votre niveau.",
          sets: "2",
          reps: "20-30 secondes",
          rest: "30 secondes",
          intensity: "Modérée",
          tips: "Engagez les abdominaux et gardez le corps aligné.",
          diabetesAdaptation: "Renforce les muscles profonds sans impact glycémique majeur.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Planche+modifiée",
        },
        {
          name: "Marche avec intervalles",
          category: "cardio",
          description: "Alternez 30 secondes de marche rapide avec 60 secondes de marche normale.",
          sets: "1",
          reps: "8 minutes",
          rest: "Aucun",
          intensity: "Modérée",
          tips: "Augmentez progressivement l'intensité des intervalles rapides.",
          diabetesAdaptation: "Excellent pour la santé cardiovasculaire et la gestion du glucose.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+intervalles",
        },
      ],
    },
    {
      title: "Circuit training adapté",
      description: "Entraînement en circuit combinant cardio et renforcement",
      duration: "40 minutes",
      intensity: "Modérée",
      glucoseImpact: "Modéré à élevé",
      warmup: "5 minutes d'échauffement progressif avec mobilisation articulaire.",
      cooldown: "5 minutes d'étirements statiques et de respiration profonde.",
      diabetesTips:
        "Surveillez votre glycémie avant et après ce type d'entraînement. Ayez une collation à portée de main en cas d'hypoglycémie.",
      exercises: [
        {
          name: "Marche sur place avec genoux hauts",
          category: "cardio",
          description: "Marchez sur place en levant les genoux à hauteur de hanches.",
          sets: "3",
          reps: "45 secondes",
          rest: "15 secondes",
          intensity: "Modérée",
          tips: "Utilisez vos bras pour augmenter l'intensité.",
          diabetesAdaptation: "Adaptez la hauteur des genoux selon votre condition physique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Genoux+hauts",
        },
        {
          name: "Squats partiels",
          category: "force",
          description: "Descendez partiellement en position de squat, puis remontez.",
          sets: "3",
          reps: "45 secondes",
          rest: "15 secondes",
          intensity: "Modérée",
          tips: "Gardez le dos droit et les genoux derrière les orteils.",
          diabetesAdaptation: "Réduisez l'amplitude si vous avez des problèmes articulaires.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Squats+partiels",
        },
        {
          name: "Élévations latérales des bras",
          category: "force",
          description: "Levez les bras sur les côtés jusqu'à hauteur d'épaules.",
          sets: "3",
          reps: "45 secondes",
          rest: "15 secondes",
          intensity: "Faible à modérée",
          tips: "Utilisez des bouteilles d'eau comme poids légers si nécessaire.",
          diabetesAdaptation: "Exercice doux excellent pour la circulation des bras.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Élévations+bras",
        },
        {
          name: "Marche rapide sur place",
          category: "cardio",
          description: "Marchez rapidement sur place en balançant les bras.",
          sets: "3",
          reps: "45 secondes",
          rest: "15 secondes",
          intensity: "Modérée",
          tips: "Concentrez-vous sur une respiration régulière.",
          diabetesAdaptation: "Excellent exercice cardio à faible impact.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+sur+place",
        },
        {
          name: "Pont fessier",
          category: "force",
          description: "Allongé sur le dos, soulevez les hanches en contractant les fessiers.",
          sets: "3",
          reps: "45 secondes",
          rest: "15 secondes",
          intensity: "Faible à modérée",
          tips: "Gardez les abdominaux engagés pendant le mouvement.",
          diabetesAdaptation: "Renforce les muscles du bas du corps sans stress cardiovasculaire.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Pont+fessier",
        },
      ],
    },
    {
      title: "Mobilité et renforcement doux",
      description: "Entraînement axé sur la mobilité et le renforcement en douceur",
      duration: "35 minutes",
      intensity: "Faible à modérée",
      glucoseImpact: "Faible",
      warmup: "5 minutes de respiration profonde et mouvements articulaires doux.",
      cooldown: "5 minutes d'étirements statiques et de relaxation.",
      diabetesTips:
        "Ce type d'entraînement est idéal les jours où votre glycémie est moins stable ou lorsque vous ressentez de la fatigue.",
      exercises: [
        {
          name: "Yoga doux ou étirements",
          category: "mobilité",
          description: "Série de postures de yoga adaptées ou d'étirements.",
          sets: "1",
          reps: "10 minutes",
          rest: "Au besoin",
          intensity: "Faible",
          tips: "Respirez profondément et ne forcez jamais un étirement.",
          diabetesAdaptation: "Excellent pour réduire le stress et améliorer la circulation.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Yoga+doux",
        },
        {
          name: "Exercices d'équilibre",
          category: "équilibre",
          description: "Tenez-vous sur une jambe ou pratiquez d'autres exercices d'équilibre.",
          sets: "2",
          reps: "5 minutes",
          rest: "Au besoin",
          intensity: "Faible",
          tips: "Utilisez un support stable si nécessaire.",
          diabetesAdaptation: "Crucial pour les diabétiques ayant une neuropathie périphérique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Exercices+équilibre",
        },
        {
          name: "Renforcement isométrique doux",
          category: "force",
          description: "Maintenez des positions qui engagent les muscles sans mouvement.",
          sets: "2",
          reps: "5 minutes",
          rest: "Au besoin",
          intensity: "Faible à modérée",
          tips: "Concentrez-vous sur la contraction musculaire et la respiration.",
          diabetesAdaptation: "Renforce les muscles avec un impact minimal sur la glycémie.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Isométrique",
        },
        {
          name: "Marche de récupération",
          category: "cardio",
          description: "Marche lente et détendue.",
          sets: "1",
          reps: "10 minutes",
          rest: "Aucun",
          intensity: "Faible",
          tips: "Concentrez-vous sur la posture et la respiration profonde.",
          diabetesAdaptation: "Idéal pour améliorer la circulation sans stress glycémique.",
          imageUrl: "/placeholder.svg?height=300&width=400&text=Marche+récupération",
        },
      ],
    },
  ]

  return workouts[day % workouts.length]
}
