import type { SampleTexts } from "../sample-texts";

/** What the meetings are about. */
export const meetings: SampleTexts["meetings"] = {
  topics: [
    {
      ar: "مراجعة بنود التسليم",
      en: "Handover clauses review",
      fr: "Revue des clauses de livraison",
      de: "Besprechung der Übergabeklauseln",
      es: "Revisión de las cláusulas de entrega",
      it: "Revisione delle clausole di consegna",
    },
    {
      ar: "أسئلة فريق المبيعات عن العقد",
      en: "The sales team's questions on the contract",
      fr: "Questions des vendeurs sur le contrat",
      de: "Fragen des Verkaufs zum Vertrag",
      es: "Dudas de ventas sobre el contrato",
      it: "Domande dei venditori sul contratto",
    },
    {
      ar: "توقيع النسخة النهائية",
      en: "Signing the final version",
      fr: "Signature de la version définitive",
      de: "Unterzeichnung der Endfassung",
      es: "Firma de la versión definitiva",
      it: "Firma della versione definitiva",
    },
  ],
  requestNote: {
    ar: "لدى المشترين أسئلة متكررة عن بند التأخير.",
    en: "Buyers keep asking about the clause on delays.",
    fr: "Les acheteurs nous interrogent souvent sur la clause de retard.",
    de: "Käufer fragen immer wieder nach der Klausel zum Verzug.",
    es: "Los compradores preguntan mucho por la cláusula de retrasos.",
    it: "Gli acquirenti chiedono spesso della clausola sui ritardi.",
  },
};

/** The chats, line by line. */
export const chats: SampleTexts["chats"] = {
  first: [
    {
      ar: "مرحباً سارة، هل يحمي العقد الجديد المشتري إذا تأخر التسليم؟",
      en: "Hi Sarah, does the new contract protect the buyer if handover is late?",
      fr: "Bonjour Sophie, le nouveau contrat protège-t-il l’acheteur en cas de retard de livraison ?",
      de: "Hallo Sabine, schützt der neue Vertrag die Käufer, wenn sich die Übergabe verzögert?",
      es: "Hola Sofía, ¿el nuevo contrato protege al comprador si la entrega se retrasa?",
      it: "Ciao Sara, il nuovo contratto tutela l’acquirente se la consegna è in ritardo?",
    },
    {
      ar: "أهلاً فيصل، نعم. بعد ستين يوماً يحق له تعويض محدد أو الانسحاب.",
      en: "Hi Frank, yes. After sixty days they can claim a fixed amount or withdraw.",
      fr: "Bonjour François, oui. Après soixante jours, il peut demander une somme fixe ou se retirer.",
      de: "Hallo Felix, ja. Nach sechzig Tagen gibt es einen festen Betrag oder ein Rücktrittsrecht.",
      es: "Hola Fernando, sí. A los sesenta días puede pedir una cantidad fija o desistir.",
      it: "Ciao Fabio, sì. Dopo sessanta giorni può chiedere una somma fissa o recedere.",
    },
    {
      ar: "ممتاز، هذا ما يسأل عنه الجميع. متى تصلنا المسودة؟",
      en: "Excellent, that's what everyone asks about. When do we get the draft?",
      fr: "Parfait, c’est ce que tout le monde demande. Quand recevrons-nous le projet ?",
      de: "Sehr gut, danach fragen alle. Wann bekommen wir den Entwurf?",
      es: "Perfecto, es lo que pregunta todo el mundo. ¿Cuándo recibimos el borrador?",
      it: "Ottimo, è quello che chiedono tutti. Quando riceviamo la bozza?",
    },
    {
      ar: "غداً صباحاً، وفيها ملاحظة بجانب كل بند تغيّر.",
      en: "Tomorrow morning, with a note beside every clause that changed.",
      fr: "Demain matin, avec une note à côté de chaque clause modifiée.",
      de: "Morgen früh, mit einer Notiz neben jeder geänderten Klausel.",
      es: "Mañana por la mañana, con una nota junto a cada cláusula modificada.",
      it: "Domattina, con una nota accanto a ogni clausola modificata.",
    },
  ],
  second: [
    {
      ar: "نورة، طلب العلامة التجارية جاهز، وننتظر موافقتكم على الوصف.",
      en: "Nora, the trademark application is ready. We just need your approval of the wording.",
      fr: "Noémie, la demande de marque est prête. Il ne manque que votre accord sur le libellé.",
      de: "Nora, der Markenantrag ist fertig. Es fehlt nur Ihre Freigabe des Wortlauts.",
      es: "Nuria, la solicitud de marca está lista. Solo falta que apruebes la descripción.",
      it: "Noemi, la domanda di marchio è pronta. Manca solo la tua approvazione del testo.",
    },
    {
      ar: "هل يشمل الألعاب التعليمية أيضاً؟ نفكر فيها للعام القادم.",
      en: "Does it cover learning games too? We're thinking about them for next year.",
      fr: "Couvre-t-elle aussi les jeux éducatifs ? Nous y pensons pour l’an prochain.",
      de: "Deckt er auch Lernspiele ab? Wir denken für nächstes Jahr darüber nach.",
      es: "¿Incluye también los juegos educativos? Los estamos pensando para el año que viene.",
      it: "Copre anche i giochi didattici? Ci stiamo pensando per l’anno prossimo.",
    },
    {
      ar: "أضفناها الآن، فإضافتها لاحقاً تحتاج إلى طلب جديد.",
      en: "We've added them now, because adding them later would need a new application.",
      fr: "Nous venons de les ajouter, car le faire plus tard exigerait une nouvelle demande.",
      de: "Wir haben sie jetzt ergänzt, denn später bräuchte es einen neuen Antrag.",
      es: "Los hemos añadido ya, porque hacerlo después exigiría una nueva solicitud.",
      it: "Li abbiamo aggiunti ora, perché farlo dopo richiederebbe una nuova domanda.",
    },
  ],
  fourth: [
    {
      ar: "شريكنا الأول يريد البدء قبل توقيع الاتفاقية، هل هذا ممكن؟",
      en: "Our first partner wants to start before signing. Is that possible?",
      fr: "Notre premier partenaire veut commencer avant la signature. Est-ce possible ?",
      de: "Unser erster Partner möchte vor der Unterschrift beginnen. Geht das?",
      es: "Nuestro primer socio quiere empezar antes de firmar. ¿Es posible?",
      it: "Il nostro primo partner vuole iniziare prima della firma. È possibile?",
    },
    {
      ar: "الأفضل ألا يبدأ. نرسل له اليوم ورقة شروط قصيرة يوقّعها أولاً.",
      en: "Better not. We'll send a short term sheet today to sign first.",
      fr: "Mieux vaut éviter. Nous lui envoyons aujourd’hui une courte lettre d’intention à signer d’abord.",
      de: "Besser nicht. Wir schicken heute ein kurzes Eckpunktepapier, das zuerst unterschrieben wird.",
      es: "Mejor que no. Hoy le enviamos una breve hoja de términos para que la firme antes.",
      it: "Meglio di no. Oggi gli mandiamo una breve lettera d’intenti da firmare prima.",
    },
  ],
  team: [
    {
      ar: "عمر، كم مورداً وقّع مع نهر حتى الآن؟",
      en: "Oliver, how many suppliers have signed with Nahr so far?",
      fr: "Olivier, combien de fournisseurs ont signé avec Nahr ?",
      de: "Oskar, wie viele Lieferanten haben bei Nahr schon unterschrieben?",
      es: "Óscar, ¿cuántos proveedores han firmado ya con Nahr?",
      it: "Ottavio, quanti fornitori hanno già firmato con Nahr?",
    },
    {
      ar: "النموذج عند ماجد للمراجعة، ونبدأ التوقيع الأسبوع القادم.",
      en: "Matthew is reviewing the template. Signing starts next week.",
      fr: "Mathieu relit le modèle. Les signatures commencent la semaine prochaine.",
      de: "Matthias prüft die Vorlage. Nächste Woche beginnen die Unterschriften.",
      es: "Manuel está revisando el modelo. Las firmas empiezan la semana que viene.",
      it: "Marco sta rivedendo il modello. Le firme iniziano la prossima settimana.",
    },
    {
      ar: "جيد، ابدؤوا بالموردين الذين لديهم شحنة في الطريق.",
      en: "Good. Start with the suppliers who have a shipment on its way.",
      fr: "Bien. Commencez par ceux dont une livraison est en route.",
      de: "Gut. Beginnt mit den Lieferanten, deren Ware schon unterwegs ist.",
      es: "Bien. Empezad por los que tienen un envío en camino.",
      it: "Bene. Iniziate da quelli con una spedizione in viaggio.",
    },
  ],
};
