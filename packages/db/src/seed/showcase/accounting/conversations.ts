import type { SampleTexts } from "../sample-texts";

/** What the meetings are about. */
export const meetings: SampleTexts["meetings"] = {
  topics: [
    {
      ar: "مراجعة تسويات المواقع",
      en: "Site reconciliations review",
      fr: "Revue des rapprochements par chantier",
      de: "Besprechung der Baustellenabstimmung",
      es: "Revisión de las conciliaciones por obra",
      it: "Revisione delle riconciliazioni per cantiere",
    },
    {
      ar: "أسئلة قبل زيارة المراجع",
      en: "Questions before the audit",
      fr: "Questions avant l’audit",
      de: "Fragen vor der Prüfung",
      es: "Preguntas antes de la auditoría",
      it: "Domande prima della revisione",
    },
    {
      ar: "خطة إقفال السنة",
      en: "Year-end timetable",
      fr: "Calendrier de clôture",
      de: "Zeitplan für den Jahresabschluss",
      es: "Calendario de cierre",
      it: "Calendario di chiusura",
    },
  ],
  requestNote: {
    ar: "نحتاج إلى توضيح الدفعات المقدمة في موقعين.",
    en: "We need to go through the advance payments on two sites.",
    fr: "Nous avons besoin de revoir les acomptes de deux chantiers.",
    de: "Wir möchten die Anzahlungen auf zwei Baustellen besprechen.",
    es: "Necesitamos aclarar los anticipos de dos obras.",
    it: "Dobbiamo chiarire gli acconti di due cantieri.",
  },
};

/** The chats, line by line. */
export const chats: SampleTexts["chats"] = {
  first: [
    {
      ar: "مرحباً سارة، ماذا ينقصكم لإقفال السنة؟",
      en: "Hi Sarah, what are you still missing to close the year?",
      fr: "Bonjour Sophie, que vous manque-t-il pour clôturer l’année ?",
      de: "Hallo Sabine, was fehlt Ihnen noch für den Jahresabschluss?",
      es: "Hola Sofía, ¿qué os falta para cerrar el año?",
      it: "Ciao Sara, che cosa vi manca per chiudere l’anno?",
    },
    {
      ar: "أهلاً فيصل، ثلاث فواتير حديد وكشف بنك الشهر الماضي.",
      en: "Hi Frank, three steel invoices and last month's bank statement.",
      fr: "Bonjour François, trois factures d’acier et le relevé bancaire du mois dernier.",
      de: "Hallo Felix, drei Stahlrechnungen und der Kontoauszug vom letzten Monat.",
      es: "Hola Fernando, tres facturas de acero y el extracto bancario del mes pasado.",
      it: "Ciao Fabio, tre fatture dell’acciaio e l’estratto conto del mese scorso.",
    },
    {
      ar: "سترسلها ريم اليوم، فهي في مكتب الموقع.",
      en: "Rachel will send them today; they're in the site office.",
      fr: "Romane les enverra aujourd’hui ; elles sont au bureau du chantier.",
      de: "Rebecca schickt sie heute; sie liegen im Baubüro.",
      es: "Rocío las enviará hoy; están en la oficina de la obra.",
      it: "Rita le manderà oggi; sono nell’ufficio del cantiere.",
    },
    {
      ar: "شكراً، بهذا تكتمل التسويات قبل اجتماع الأحد.",
      en: "Thank you. That completes the reconciliations before Sunday's meeting.",
      fr: "Merci. Les rapprochements seront ainsi terminés avant la réunion de dimanche.",
      de: "Danke. Damit sind die Abstimmungen vor dem Termin am Sonntag fertig.",
      es: "Gracias. Así las conciliaciones quedan listas antes de la reunión del domingo.",
      it: "Grazie. Così le riconciliazioni saranno finite prima della riunione di domenica.",
    },
  ],
  second: [
    {
      ar: "نورة، إقرار الربع جاهز لموافقتكم.",
      en: "Nora, this quarter's return is ready for your approval.",
      fr: "Noémie, la déclaration du trimestre attend votre validation.",
      de: "Nora, die Quartalserklärung ist bereit zur Freigabe.",
      es: "Nuria, la declaración del trimestre está lista para tu aprobación.",
      it: "Noemi, la dichiarazione del trimestre è pronta per la tua approvazione.",
    },
    {
      ar: "شكراً. لماذا زادت الضريبة عن الربع السابق؟",
      en: "Thank you. Why is the tax higher than last quarter?",
      fr: "Merci. Pourquoi la taxe est-elle plus élevée qu’au trimestre dernier ?",
      de: "Danke. Warum ist die Steuer höher als im letzten Quartal?",
      es: "Gracias. ¿Por qué el impuesto es más alto que el trimestre pasado?",
      it: "Grazie. Perché l’imposta è più alta dello scorso trimestre?",
    },
    {
      ar: "بسبب مبيعات المختبر، فهي غير معفاة. أضفنا التفصيل في الصفحة الثانية.",
      en: "It's the laboratory sales, which aren't exempt. The detail is on page two.",
      fr: "Ce sont les ventes du laboratoire, qui ne sont pas exonérées. Le détail est en page deux.",
      de: "Das liegt an den Laborumsätzen, die nicht steuerfrei sind. Die Details stehen auf Seite zwei.",
      es: "Por las ventas del laboratorio, que no están exentas. El detalle está en la página dos.",
      it: "Per le vendite del laboratorio, che non sono esenti. Il dettaglio è a pagina due.",
    },
  ],
  fourth: [
    {
      ar: "بعض أولياء الأمور لديهم حسابان! هل يمكن دمجهما؟",
      en: "Some parents have two accounts! Can they be merged?",
      fr: "Certains parents ont deux comptes ! Peut-on les fusionner ?",
      de: "Manche Eltern haben zwei Konten! Kann man sie zusammenlegen?",
      es: "¡Algunos padres tienen dos cuentas! ¿Se pueden unir?",
      it: "Alcuni genitori hanno due conti! Si possono unire?",
    },
    {
      ar: "نعم، ندمجها هذا الأسبوع، وسيظهر كل الإخوة في كشف واحد.",
      en: "Yes, we're merging them this week. Every child will be on one statement.",
      fr: "Oui, nous les fusionnons cette semaine. Tous les enfants figureront sur un seul relevé.",
      de: "Ja, das machen wir diese Woche. Alle Kinder stehen dann auf einer Übersicht.",
      es: "Sí, las unimos esta semana. Todos los hijos aparecerán en un solo estado.",
      it: "Sì, li uniamo questa settimana. Tutti i figli saranno su un unico estratto.",
    },
  ],
  team: [
    {
      ar: "عمر، هل تطابقت مدفوعات متجر رفوف؟",
      en: "Oliver, do the Rfoof payments match?",
      fr: "Olivier, les paiements de Rfoof concordent-ils ?",
      de: "Oskar, stimmen die Zahlungen von Rfoof?",
      es: "Óscar, ¿cuadran los cobros de Rfoof?",
      it: "Ottavio, i pagamenti di Rfoof tornano?",
    },
    {
      ar: "بقي فرق صغير في بوابة واحدة، وماجد يتابعه معها.",
      en: "There's a small gap with one provider. Matthew is taking it up with them.",
      fr: "Il reste un petit écart avec un prestataire. Mathieu s’en occupe avec eux.",
      de: "Bei einem Anbieter gibt es noch eine kleine Differenz. Matthias klärt das dort.",
      es: "Queda una pequeña diferencia con una pasarela. Manuel lo está viendo con ellos.",
      it: "Resta una piccola differenza con un gestore. Marco se ne sta occupando con loro.",
    },
    {
      ar: "جيد، لا ننقل الأرصدة قبل أن يُغلق الفرق.",
      en: "Good. We won't move the balances until it's closed.",
      fr: "Bien. Nous ne reprenons pas les soldes avant que ce soit réglé.",
      de: "Gut. Vorher übernehmen wir die Salden nicht.",
      es: "Bien. No traspasamos los saldos hasta que se resuelva.",
      it: "Bene. Non trasferiamo i saldi finché non è chiusa.",
    },
  ],
};
