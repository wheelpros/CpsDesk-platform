import type { SampleTexts } from "../sample-texts";

/** What the team reports to the Director. */
export const reports: SampleTexts["reports"] = {
  daily: {
    title: {
      ar: "التقرير اليومي: سواعد ووتين",
      en: "Daily report: Sawaed and Wateen",
      fr: "Rapport quotidien : Sawaed et Wateen",
      de: "Tagesbericht: Sawaed und Wateen",
      es: "Informe diario: Sawaed y Wateen",
      it: "Rapporto giornaliero: Sawaed e Wateen",
    },
    tasks: [
      {
        task: {
          ar: "طلب الفواتير الناقصة من سواعد البناء",
          en: "Ask Sawaed Contracting for the missing invoices",
          fr: "Demander les factures manquantes à Sawaed Construction",
          de: "Fehlende Rechnungen bei Sawaed Bau anfordern",
          es: "Pedir las facturas que faltan a Construcciones Sawaed",
          it: "Chiedere le fatture mancanti a Costruzioni Sawaed",
        },
        outcome: {
          ar: "أرسلت ريم اثنتين من ثلاث.",
          en: "Rachel has sent two of the three.",
          fr: "Romane en a envoyé deux sur trois.",
          de: "Rebecca hat zwei von drei geschickt.",
          es: "Rocío ha enviado dos de las tres.",
          it: "Rita ne ha mandate due su tre.",
        },
      },
      {
        task: {
          ar: "إرسال إقرار الربع إلى عيادة وتين",
          en: "Send the quarterly return to Wateen Medical Clinic",
          fr: "Envoyer la déclaration du trimestre à la Clinique médicale Wateen",
          de: "Die Quartalserklärung an die Arztpraxis Wateen senden",
          es: "Enviar la declaración trimestral a Clínica médica Wateen",
          it: "Inviare la dichiarazione trimestrale a Clinica medica Wateen",
        },
        outcome: {
          ar: "أُرسل وهو بانتظار موافقة نورة.",
          en: "Sent, and waiting for Nora's approval.",
          fr: "Envoyée, en attente de la validation de Noémie.",
          de: "Gesendet, wartet auf Noras Freigabe.",
          es: "Enviada, a la espera de la aprobación de Nuria.",
          it: "Inviata, in attesa dell’approvazione di Noemi.",
        },
      },
    ],
    outstanding: {
      ar: "سجلات الطلاب من المدرسة الثالثة لمدارس بيان.",
      en: "Pupil records from Bayan Private Schools' third school.",
      fr: "Les dossiers d’élèves de la troisième école Bayan.",
      de: "Die Schülerdaten der dritten Bayan Schule.",
      es: "Los registros de alumnos del tercer colegio Bayan.",
      it: "I registri degli alunni della terza scuola Bayan.",
    },
    priorities: {
      ar: "الاتصال بالمدرسة الثالثة صباح الغد.",
      en: "Call the third school tomorrow morning.",
      fr: "Appeler la troisième école demain matin.",
      de: "Morgen früh die dritte Schule anrufen.",
      es: "Llamar al tercer colegio mañana por la mañana.",
      it: "Chiamare la terza scuola domattina.",
    },
  },
  checks: {
    title: {
      ar: "فحوصات نقل دفاتر متجر رفوف",
      en: "Rfoof bookkeeping move checks",
      fr: "Contrôles de la reprise comptable de Rfoof",
      de: "Prüfungen zur Umstellung bei Rfoof",
      es: "Comprobaciones del traspaso contable de Rfoof",
      it: "Controlli sul passaggio contabile di Rfoof",
    },
    tasks: [
      {
        task: {
          ar: "مقارنة أرصدة السنتين بالنظام القديم",
          en: "Compare two years of balances with the old system",
          fr: "Comparer deux années de soldes avec l’ancien système",
          de: "Salden aus zwei Jahren mit dem alten System vergleichen",
          es: "Comparar los saldos de dos años con el sistema antiguo",
          it: "Confrontare i saldi di due anni con il vecchio sistema",
        },
        outcome: {
          ar: "متطابقة ما عدا شهراً واحداً.",
          en: "They match, except for one month.",
          fr: "Ils concordent, sauf pour un mois.",
          de: "Sie stimmen bis auf einen Monat überein.",
          es: "Coinciden, salvo un mes.",
          it: "Coincidono, tranne un mese.",
        },
      },
      {
        task: {
          ar: "إعداد صلاحيات فريق المتجر",
          en: "Set up access for the shop's team",
          fr: "Configurer les accès de l’équipe de la boutique",
          de: "Zugänge für das Shop-Team einrichten",
          es: "Configurar los accesos del equipo de la tienda",
          it: "Impostare gli accessi per il team del negozio",
        },
        outcome: {
          ar: "يستطيع أربعة أشخاص إضافة القيود.",
          en: "Four people can add entries.",
          fr: "Quatre personnes peuvent saisir des écritures.",
          de: "Vier Personen können Buchungen anlegen.",
          es: "Cuatro personas pueden añadir asientos.",
          it: "Quattro persone possono aggiungere registrazioni.",
        },
      },
    ],
    challenge: {
      ar: "تقارير إحدى بوابات الدفع لا تفصل الرسوم.",
      en: "One payment provider's reports don't show its fees apart.",
      fr: "Les rapports d’un prestataire de paiement ne séparent pas ses frais.",
      de: "Ein Zahlungsanbieter weist seine Gebühren nicht getrennt aus.",
      es: "Los informes de una pasarela de pago no separan sus comisiones.",
      it: "I rapporti di un gestore dei pagamenti non separano le commissioni.",
    },
    feedback: {
      ar: "اجعلها للاطلاع فقط لمن لا يعمل في الحسابات.",
      en: "Make it view-only for anyone who doesn't work on the accounts.",
      fr: "Limitez à la lecture seule pour ceux qui ne travaillent pas sur les comptes.",
      de: "Bitte nur Lesezugriff für alle, die nicht in der Buchhaltung arbeiten.",
      es: "Que sea solo lectura para quien no trabaje en contabilidad.",
      it: "Imposta la sola lettura per chi non lavora alla contabilità.",
    },
  },
  budgetsOutcome: {
    ar: "اعتُمدت أربع ميزانيات من خمس، والدرب ترد الأحد.",
    en: "Four of five agreed; Darb replies on Sunday.",
    fr: "Quatre sur cinq validés ; Darb répond dimanche.",
    de: "Vier von fünf bestätigt; Darb antwortet am Sonntag.",
    es: "Cuatro de cinco acordados; Darb responde el domingo.",
    it: "Quattro su cinque approvati; Darb risponde domenica.",
  },
  hiring: {
    task: {
      ar: "مقابلة مرشحين لوظيفة محاسب",
      en: "Interview candidates for the accountant role",
      fr: "Rencontrer des candidats au poste de comptable",
      de: "Bewerbungsgespräche für die Buchhaltungsstelle führen",
      es: "Entrevistar candidatos para el puesto de contable",
      it: "Colloqui per il ruolo di contabile",
    },
    outcome: {
      ar: "قابلنا أربعة، وواحد يبدأ الشهر القادم.",
      en: "Met four; one starts next month.",
      fr: "Quatre rencontrés ; une personne commence le mois prochain.",
      de: "Vier getroffen; eine Person fängt nächsten Monat an.",
      es: "Hemos visto a cuatro; una persona empieza el mes que viene.",
      it: "Incontrati quattro; una persona inizia il mese prossimo.",
    },
  },
};
