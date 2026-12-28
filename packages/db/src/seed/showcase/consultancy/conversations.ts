import type { SampleTexts } from "../sample-texts";

/** What the meetings are about. */
export const meetings: SampleTexts["meetings"] = {
  topics: [
    {
      ar: "مراجعة خريطة العمليات",
      en: "Process map review",
      fr: "Revue de la cartographie des processus",
      de: "Besprechung der Prozesslandkarte",
      es: "Revisión del mapa de procesos",
      it: "Revisione della mappa dei processi",
    },
    {
      ar: "اختيار خط التجربة",
      en: "Choosing the trial line",
      fr: "Choix de la ligne d’essai",
      de: "Auswahl der Testlinie",
      es: "Elección de la línea de prueba",
      it: "Scelta della linea di prova",
    },
    {
      ar: "خطة تدريب الورديات",
      en: "Shift training plan",
      fr: "Plan de formation des équipes",
      de: "Schulungsplan für die Schichten",
      es: "Plan de formación de los turnos",
      it: "Piano di formazione dei turni",
    },
  ],
  requestNote: {
    ar: "نريد أن يحضر مشرفو الورديات الثلاث.",
    en: "We'd like the supervisors of all three shifts to be there.",
    fr: "Nous aimerions que les responsables des trois équipes soient présents.",
    de: "Wir möchten, dass die Leiter aller drei Schichten dabei sind.",
    es: "Nos gustaría que asistieran los supervisores de los tres turnos.",
    it: "Vorremmo che fossero presenti i capiturno di tutti e tre i turni.",
  },
};

/** The chats, line by line. */
export const chats: SampleTexts["chats"] = {
  first: [
    {
      ar: "مرحباً سارة، متى تكون خريطة العمليات جاهزة؟",
      en: "Hi Sarah, when will the process map be ready?",
      fr: "Bonjour Sophie, quand la cartographie des processus sera-t-elle prête ?",
      de: "Hallo Sabine, wann ist die Prozesslandkarte fertig?",
      es: "Hola Sofía, ¿cuándo estará listo el mapa de procesos?",
      it: "Ciao Sara, quando sarà pronta la mappa dei processi?",
    },
    {
      ar: "أهلاً فيصل، المسودة في مرحلتها الآن. أكبر تأخير بين القطع والتغليف.",
      en: "Hi Frank, the draft is on its phase now. The longest wait is between cutting and packing.",
      fr: "Bonjour François, le projet est dans sa phase. La plus longue attente se situe entre la découpe et l’emballage.",
      de: "Hallo Felix, der Entwurf liegt jetzt in der Phase. Die längste Wartezeit ist zwischen Zuschnitt und Verpackung.",
      es: "Hola Fernando, el borrador ya está en su fase. La mayor espera está entre el corte y el embalaje.",
      it: "Ciao Fabio, la bozza è già nella sua fase. L’attesa più lunga è tra taglio e imballaggio.",
    },
    {
      ar: "هذا ما توقعته. سأراجعها مع ريم ومشرفي الورديات اليوم.",
      en: "That's what I suspected. I'll go through it with Rachel and the supervisors today.",
      fr: "C’est bien ce que je pensais. Je la revois aujourd’hui avec Romane et les responsables.",
      de: "Das habe ich vermutet. Ich gehe sie heute mit Rebecca und den Schichtleitern durch.",
      es: "Es lo que sospechaba. Lo repaso hoy con Rocío y los supervisores.",
      it: "Lo sospettavo. La rivedo oggi con Rita e i capiturno.",
    },
    {
      ar: "ممتاز، ونختار خط التجربة في اجتماع الأحد.",
      en: "Perfect. We'll choose the trial line at Sunday's meeting.",
      fr: "Parfait. Nous choisirons la ligne d’essai à la réunion de dimanche.",
      de: "Perfekt. Die Testlinie wählen wir am Sonntag im Termin aus.",
      es: "Perfecto. Elegiremos la línea de prueba en la reunión del domingo.",
      it: "Perfetto. Sceglieremo la linea di prova nella riunione di domenica.",
    },
  ],
  second: [
    {
      ar: "نورة، أرسلنا لكم المسودة الأولى من ميثاق العائلة.",
      en: "Nora, we've sent you the first draft of the family charter.",
      fr: "Noémie, nous vous avons envoyé le premier projet de charte familiale.",
      de: "Nora, wir haben Ihnen den ersten Entwurf der Familienverfassung geschickt.",
      es: "Nuria, os hemos enviado el primer borrador del protocolo familiar.",
      it: "Noemi, vi abbiamo inviato la prima bozza del patto di famiglia.",
    },
    {
      ar: "واضحة ومتوازنة. هل يمكن توضيح فقرة توظيف الأقارب؟",
      en: "It's clear and fair. Could you spell out the part about hiring relatives?",
      fr: "Il est clair et équilibré. Pourriez-vous préciser la partie sur l’embauche de proches ?",
      de: "Klar und ausgewogen. Können Sie den Teil zur Einstellung von Verwandten genauer fassen?",
      es: "Es claro y equilibrado. ¿Podéis concretar la parte sobre contratar a familiares?",
      it: "È chiara ed equilibrata. Potete precisare la parte sull’assunzione di parenti?",
    },
    {
      ar: "نعم، سنضيف مثالين وتصلكم النسخة الثانية غداً.",
      en: "Yes, we'll add two examples and send the second version tomorrow.",
      fr: "Oui, nous ajouterons deux exemples et vous recevrez la deuxième version demain.",
      de: "Ja, wir ergänzen zwei Beispiele und schicken morgen die zweite Fassung.",
      es: "Sí, añadiremos dos ejemplos y mañana tendréis la segunda versión.",
      it: "Sì, aggiungeremo due esempi e domani avrete la seconda versione.",
    },
  ],
  fourth: [
    {
      ar: "لاحظنا فرقاً كبيراً بين الرف والنظام في فرعين!",
      en: "We found a big gap between shelf and system in two branches!",
      fr: "Nous avons constaté un gros écart entre le rayon et le système dans deux pharmacies !",
      de: "In zwei Filialen gibt es eine große Abweichung zwischen Regal und System!",
      es: "¡Hemos visto una gran diferencia entre estante y sistema en dos farmacias!",
      it: "Abbiamo trovato una grossa differenza tra scaffale e sistema in due farmacie!",
    },
    {
      ar: "رأينا ذلك في الجرد أيضاً. قواعد إعادة الطلب تعالجه، وستصلكم الأسبوع القادم.",
      en: "We saw it in the count too. The reorder rules deal with it; you'll have them next week.",
      fr: "Nous l’avons vu aussi pendant l’inventaire. Les règles de réapprovisionnement y répondent ; vous les aurez la semaine prochaine.",
      de: "Das haben wir bei der Inventur auch gesehen. Die Regeln für Nachbestellungen lösen das; sie kommen nächste Woche.",
      es: "También lo vimos en el inventario. Las reglas de reposición lo resuelven; las tendréis la próxima semana.",
      it: "L’abbiamo visto anche nell’inventario. Le regole di riordino lo risolvono; le avrete la prossima settimana.",
    },
  ],
  team: [
    {
      ar: "عمر، هل اكتملت بيانات المدن الست؟",
      en: "Oliver, do we have the figures for all six cities?",
      fr: "Olivier, avons-nous les chiffres des six villes ?",
      de: "Oskar, haben wir die Zahlen für alle sechs Städte?",
      es: "Óscar, ¿tenemos los datos de las seis ciudades?",
      it: "Ottavio, abbiamo i dati di tutte e sei le città?",
    },
    {
      ar: "نعم، والملخص على المرحلة. ماجد يفضّل البدء بمدينتين.",
      en: "Yes, the summary is on the phase. Matthew would rather start with two.",
      fr: "Oui, la synthèse est dans la phase. Mathieu préfère commencer par deux.",
      de: "Ja, die Zusammenfassung liegt in der Phase. Matthias möchte mit zwei anfangen.",
      es: "Sí, el resumen está en la fase. Manuel prefiere empezar por dos.",
      it: "Sì, la sintesi è nella fase. Marco preferisce partire da due.",
    },
    {
      ar: "منطقي. لنبنِ السيناريوهات على هذا الأساس.",
      en: "Makes sense. Let's build the scenarios on that.",
      fr: "C’est logique. Construisons les scénarios sur cette base.",
      de: "Klingt vernünftig. Dann bauen wir die Szenarien darauf auf.",
      es: "Tiene sentido. Preparemos los escenarios sobre esa base.",
      it: "Ha senso. Costruiamo gli scenari su questa base.",
    },
  ],
};
