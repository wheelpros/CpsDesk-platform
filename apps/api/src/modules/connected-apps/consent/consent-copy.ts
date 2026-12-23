import type { Locale } from "@cpsdesk/contracts";

/** `{{app}}` is replaced by the isolated app name, `{{count}}` by the number of change areas. */
type Copy = {
  title: string;
  intro: string;
  identity: string;
  appDomain: string;
  see: string;
  untick: string;
  tick: string;
  change: string;
  count: Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };
  confirm: string;
  readNow: string;
  disclosure: string;
  allow: string;
  deny: string;
  blocked: string;
};
export const consentCopy: Record<Locale, Copy> = {
  en: {
    title: "Connect {{app}}",
    intro:
      "{{app}} can only see what you can see. It always reads your name, company and approved access.",
    identity: "{{app}} can read your name, company and approved access. It can't change anything.",
    appDomain: "App domain",
    see: "What {{app}} can see",
    untick: "Untick anything you don't want to share.",
    tick: "Tick what you want to share.",
    change: "What {{app}} can change",
    count: {
      one: "{{count}} area, off until you tick it",
      other: "{{count}} areas, all off until you tick them",
    },
    confirm: "{{app}} shows you a summary and asks before each change.",
    readNow: "Marking items as read happens right away.",
    disclosure: "Disconnecting cannot recall data already shared.",
    allow: "Allow access",
    deny: "Deny",
    blocked: "Your Director has not allowed this app. Ask them to turn it on in Settings.",
  },
  ar: {
    title: "ربط {{app}}",
    intro: "يرى {{app}} فقط ما يمكنك رؤيته، ويقرأ دائمًا اسمك وشركتك والصلاحيات المعتمدة.",
    identity: "يمكن لـ {{app}} قراءة اسمك وشركتك والصلاحيات المعتمدة. لا يمكنه إجراء تغييرات.",
    appDomain: "نطاق التطبيق",
    see: "ما يمكن لـ {{app}} رؤيته",
    untick: "ألغِ تحديد أي شيء لا تريد مشاركته.",
    tick: "حدد ما تريد مشاركته.",
    change: "ما يمكن لـ {{app}} تغييره",
    count: {
      zero: "لا توجد مجالات",
      one: "مجال واحد، متوقف حتى تحدده",
      two: "مجالان، كلاهما متوقف حتى تحددهما",
      few: "{{count}} مجالات، كلها متوقفة حتى تحددها",
      many: "{{count}} مجالًا، كلها متوقفة حتى تحددها",
      other: "{{count}} مجال، كلها متوقفة حتى تحددها",
    },
    confirm: "يعرض {{app}} ملخصًا ويطلب موافقتك قبل كل تغيير.",
    readNow: "التعليم كمقروء يتم مباشرة.",
    disclosure: "قطع الاتصال لا يسترجع البيانات التي شاركتها.",
    allow: "السماح بالوصول",
    deny: "رفض",
    blocked: "لم يسمح المدير بهذا التطبيق. اطلب منه تفعيله من الإعدادات.",
  },
  fr: {
    title: "Connecter {{app}}",
    intro:
      "{{app}} ne voit que ce que vous pouvez voir. Il lit toujours votre nom, votre agence et les accès approuvés.",
    identity:
      "{{app}} peut lire votre nom, votre agence et les accès approuvés. Il ne peut rien modifier.",
    appDomain: "Domaine de l’application",
    see: "Ce que {{app}} peut voir",
    untick: "Décochez ce que vous ne voulez pas partager.",
    tick: "Cochez ce que vous voulez partager.",
    change: "Ce que {{app}} peut modifier",
    count: {
      one: "{{count}} domaine, désactivé tant que vous ne le cochez pas",
      other: "{{count}} domaines, désactivés tant que vous ne les cochez pas",
    },
    confirm: "{{app}} vous montre un résumé et demande votre accord avant chaque modification.",
    readNow: "Le marquage comme lu se fait immédiatement.",
    disclosure: "La déconnexion ne récupère pas les données déjà partagées.",
    allow: "Autoriser",
    deny: "Refuser",
    blocked:
      "Votre directeur n’a pas autorisé cette application. Demandez-lui de l’activer dans les paramètres.",
  },
  de: {
    title: "{{app}} verbinden",
    intro:
      "{{app}} sieht nur, was Sie sehen können, und liest immer Ihren Namen, Ihre Agentur und die genehmigten Zugriffe.",
    identity:
      "{{app}} kann Ihren Namen, Ihre Agentur und die genehmigten Zugriffe lesen. Die App kann nichts ändern.",
    appDomain: "App-Domain",
    see: "Was {{app}} sehen kann",
    untick: "Entfernen Sie das Häkchen bei allem, was Sie nicht teilen möchten.",
    tick: "Wählen Sie aus, was Sie teilen möchten.",
    change: "Was {{app}} ändern kann",
    count: {
      one: "{{count}} Bereich, aus, bis Sie ihn anhaken",
      other: "{{count}} Bereiche, alle aus, bis Sie sie anhaken",
    },
    confirm: "{{app}} zeigt Ihnen vor jeder Änderung eine Zusammenfassung und fragt nach.",
    readNow: "Als gelesen markieren geschieht sofort.",
    disclosure: "Bereits geteilte Daten bleiben nach dem Trennen bei der App.",
    allow: "Zugriff erlauben",
    deny: "Ablehnen",
    blocked:
      "Die Geschäftsführung hat diese App nicht freigegeben. Bitten Sie dort um die Freigabe in den Einstellungen.",
  },
  es: {
    title: "Conectar {{app}}",
    intro:
      "{{app}} solo ve lo que tú puedes ver. Siempre lee tu nombre, tu agencia y los permisos aprobados.",
    identity:
      "{{app}} puede leer tu nombre, tu agencia y los permisos aprobados. No puede hacer cambios.",
    appDomain: "Dominio de la aplicación",
    see: "Lo que {{app}} puede ver",
    untick: "Desmarca lo que no quieras compartir.",
    tick: "Marca lo que quieras compartir.",
    change: "Lo que {{app}} puede cambiar",
    count: {
      one: "{{count}} área, desactivada hasta que la marques",
      other: "{{count}} áreas, todas desactivadas hasta que las marques",
    },
    confirm: "{{app}} te muestra un resumen y te pregunta antes de cada cambio.",
    readNow: "Marcar como leído se hace al momento.",
    disclosure: "Desconectarla no recupera los datos compartidos.",
    allow: "Permitir acceso",
    deny: "Denegar",
    blocked: "Tu director no ha autorizado esta aplicación. Pídele que la active en Ajustes.",
  },
  it: {
    title: "Collega {{app}}",
    intro:
      "{{app}} vede solo ciò che puoi vedere tu. Legge sempre il tuo nome, l’agenzia e le autorizzazioni approvate.",
    identity:
      "{{app}} può leggere il tuo nome, l’agenzia e le autorizzazioni approvate. Non può fare modifiche.",
    appDomain: "Dominio dell’app",
    see: "Cosa può vedere {{app}}",
    untick: "Togli la spunta a ciò che non vuoi condividere.",
    tick: "Spunta ciò che vuoi condividere.",
    change: "Cosa può modificare {{app}}",
    count: {
      one: "{{count}} area, disattivata finché non la spunti",
      other: "{{count}} aree, tutte disattivate finché non le spunti",
    },
    confirm: "{{app}} ti mostra un riepilogo e chiede conferma prima di ogni modifica.",
    readNow: "Segnare come letto avviene subito.",
    disclosure: "La disconnessione non recupera i dati già condivisi.",
    allow: "Consenti accesso",
    deny: "Rifiuta",
    blocked:
      "Il tuo direttore non ha autorizzato questa app. Chiedigli di attivarla nelle Impostazioni.",
  },
};
