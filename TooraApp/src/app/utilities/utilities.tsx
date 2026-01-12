const stationsArray = [
  {
    coordinate: {
      latitude: 33.5731,
      longitude: -7.5898,
    },
    title: "ST-WS100",
    availableBikes: [
      {
        title: "V100-01",
        battery: "100",
        price: "6",
      },
      {
        title: "V100-02",
        battery: "90",
        price: "6",
      },

      {
        title: "V100-03",
        battery: "80",
        price: "6",
      },
      {
        title: "V100-04",
        battery: "100",
        price: "6",
      },
    ],
  },
  {
    coordinate: {
      latitude: 33.5790,
      longitude:  -7.5990,
    },
    title: "ST-WS200",
    availableBikes: [
      {
        title: "V200-02",
        battery: "100",
        price: "6",
      },
      {
        title: "V200-03",
        battery: "50",
        price: "6",
      },
    ],
  },
  {
    coordinate: {
      latitude: 33.5670,
      longitude:  -7.5800,
    },
    title: "ST-WS300",
    availableBikes: [
      {
        title: "V300-01",
        battery: "100",
        price: "6",
      },
      {
        title: "V300-02",
        battery: "60",
        price: "6",
      },
      {
        title: "V300-04",
        battery: "60",
        price: "6",
      },
    ],
  },
  {
    coordinate: {
      latitude: 33.5830,
      longitude: -7.5750,
    },
    title: "ST-WS400",
    availableBikes: [
      {
        title: "V400-03",
        battery: "100",
        price: "6",
      },
    ],
  },
  {
    coordinate: {
      latitude: 33.581571,
      longitude: -7.602317,
    },
    title: "ST-WS500",
    availableBikes: [],
  },
  {
    coordinate: {
      latitude: 33.601790,
      longitude: -7.584101,
    },
    title: "ST-WS600",
    availableBikes: [
      {
        title: "V600-01",
        battery: "75",
        price: "6",
      },
      {
        title: "V600-03",
        battery: "90",
        price: "6",
      },
    ],
  },
];

const newsArray = [
  {
    id: 1,
    image: require("../assets/bike1.jpg"),
    title: "Projet TOORA",
    description: "TOORA révolutionne la mobilité urbaine avec nos vélos électriques connectés. Réservez en quelques clics ! Parfait pour vos déplacements quotidiens.",
  },
  {
    id: 2,
    image: require("../assets/bike2.jpg"),
    title: "Vélo Électrique TOORA",
    description: "Nos vélos électriques offrent une autonomie de 60km, assistance au pédalage et connexion Bluetooth. Idéal pour la ville.",
  },
  {
    id: 3,
    image: require("../assets/bike3.jpg"),
    title: "Conseils Santé",
    description: "Le vélo quotidien améliore la santé cardiovasculaire, réduit le stress et préserve l'environnement. 30 minutes par jour recommandées.",
  },
];

const helpArray = [
  {
    id: 1,
    title: "Conditions générales",
    paragraph: "La location est réservée aux personnes majeures. Un dépôt de garantie peut être requis. Le vélo doit être retourné dans l'état initial.",
  },
  {
    id: 2,
    title: "Comment ça marche",
    paragraph: "1. Trouvez une station sur la carte 2. Sélectionnez un vélo disponible 3. Réservez via l'application 4. Débloquez le vélo avec QR code 5. Roulez !",
  },
  {
    id: 3,
    title: "Tarifs",
    paragraph: "Tarif standard : 6€/heure. Abonnement mensuel : 30€ (1h/jour inclus). Forfait étudiant : -20%. Paiement sécurisé par carte ou mobile.",
  },
  {
    id: 4,
    title: "Support client",
    paragraph: "Service client disponible 7j/7 de 8h à 22h. Tél: +212 698 080 070. Email: support@TOORA.ma. Assistance technique incluse.",
  },
];

const getCurrentDate = () => {
  const today = new Date();

  const date =
    (today.getDate() < 10 ? "0" : "") +
    today.getDate() +
    "-" +
    (today.getMonth() < 10 ? "0" : "") +
    (today.getMonth() + 1) +
    "-" +
    today.getFullYear();

  const time =
    (today.getHours() < 10 ? "0" : "") +
    today.getHours() +
    ":" +
    (today.getMinutes() < 10 ? "0" : "") +
    today.getMinutes();

  return time + " / " + date;
};

export { stationsArray, newsArray, helpArray, getCurrentDate };
