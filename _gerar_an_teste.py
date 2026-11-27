"""
Gera conteúdo de teste para:
  - t1/An/index.html  → 35 capítulos
  - t1/An/1/index.html → 55 passagens longas em latim
"""
import os, re

ROOT = r'C:\Users\noteb\OneDrive\Área de Trabalho\RAÍZ\1 BACKUP SÓ HD\8 VisualStudioCode\grandeateu'

# ── 35 CAPÍTULOS ──────────────────────────────────────────────────────────────
CHAPTERS = [
    ("De Origine Erroris Antiqui",        "Virtus in ratione posita est, non in ritu vacuo."),
    ("De Progressu Humano",               "Sapientia ex dubio sano nascitur, non ex fide caeca."),
    ("De Ratione et Fide",                "Ratio lumen est perpetuum; fides umbra quam ratio expellit."),
    ("De Natura Deorum",                  "Dii qui nihil agunt nihil esse demonstrantur per rationem."),
    ("De Libertate Mentis",               "Libertas vera in mente libera incipit, non in fide aliena."),
    ("De Veritate Aeterna",               "Veritas non moritur, quamvis homines eam negare temptent."),
    ("De Ignorantia et Timore",           "Timor ignorantiam parit; scientia et ratio timorem vincunt."),
    ("De Virtute et Sapientia",           "Virtus sine sapientia magna stultitia est hominis."),
    ("De Rebus Humanis",                  "Res humanae ratione et labore, non precatione, ordinantur."),
    ("De Causis Rerum",                   "Causas rerum naturalibus principiis et observatione investigamus."),
    ("De Mundo et Ordine",                "Mundus ordinem naturalem habet quem ratio humana detegit."),
    ("De Morte et Vita",                  "Mors non timenda est; vita honeste et plene vivenda est."),
    ("De Historia et Memoria",            "Historia magistra vitae est; ex ea sapientia nostra crescit."),
    ("De Scientia et Arte",               "Scientia et ars humanam dignitatem augent et defendunt."),
    ("De Societate et Lege",              "Societas legibus humanis per consensum factis regitur."),
    ("De Bono et Malo",                   "Bonum et malum homines per rationem et experientiam definiunt."),
    ("De Anima et Corpore",               "Anima et corpus unum sunt; mors utrumque in pacem dissolvit."),
    ("De Tempore et Spatio",              "Tempus et spatium fundamenta rerum sunt, non creatura dei."),
    ("De Philosophia Vera",               "Philosophia vera semper quaerit et numquam definitive credit."),
    ("De Religione et Ratione",           "Religio et ratio saepe pugnant; ratio vincere debet."),
    ("De Deo Absente",                    "Deus qui nusquam apparet et nihil demonstrat nusquam est."),
    ("De Mente et Materia",               "Mens ex materia oritur et sine materia non existit."),
    ("De Progressu Scientiae",            "Scientia progreditur in aeternum; dogma in loco manet."),
    ("De Ethica Sine Deo",                "Ethica sine deo non solum possibilis sed necessaria est."),
    ("De Iustitia et Aequitate",          "Iustitia ex aequitate humana per rationem aedificatur."),
    ("De Pulchritudine Veritatis",        "Veritas pulchra est, quamvis amara saepe sit."),
    ("De Cognitione et Dubio",            "Dubium sanum principium omnis verae cognitionis est."),
    ("De Natura Hominis",                 "Homo natura sua rationalis et socialis et liber est."),
    ("De Futuro et Praesenti",            "Futurum ex praesenti ratione et labore, non ex spe vana, aedificamus."),
    ("De Arte Vivendi",                   "Ars vivendi vera est ars rationaliter et honeste cogitandi agendique."),
    ("De Silentio et Clamore",            "Silentium deorum omnium clamore hominum ratione utentium repletur."),
    ("De Potestate et Humilitate",        "Potestas vera ex scientia et sapientia, non ex auctoritate sola, venit."),
    ("De Amore et Odio",                  "Amor et odium ex natura humana et experientia, non ex mandato dei, nascuntur."),
    ("De Fortitudine Mentis",             "Fortitudo mentis in amore veritatis et in tolerantia erroris stat."),
    ("De Fine et Principio",              "Omnia quae incipiunt finiunt; sapientia in hac veritate agnoscenda est."),
]

# ── 55 PASSAGENS LONGAS ────────────────────────────────────────────────────────
PASSAGES = [
    "Ex nihilo nihil fit; omnia causas naturales habent quae per rationem et observationem investigari possunt. Mundus noster non ex voluntate divina sed ex legibus physicis et chemicis ortus est, quarum investigatio sola vera cognitio est. Homo qui hoc intelligit liberior est et sapientior quam qui causas rerum in voluntate dei quaerit et expectat. Causae naturales sufficientes sunt ad omnia explicanda; causa supernaturalis superflua est et ad veram cognitionem inutilis. Ratio humana, cum diligenter applicatur, omnia phaenomena naturalia explicare potest sine recursu ad voluntatem supernaturalem quae nusquam demonstrata est.",

    "Non deus sed homo ipse mundi faber et custos est, quia homo solus in terris agit et cogitat et aedificat et destruit. Dei qui nihil faciunt et nihil loquuntur et nihil demonstrant imagines sunt mentis humanae timorem et ignorantiam nutrientis per saecula. Homo qui sibi ipsi auctor esse audet et responsabilitatem suorum actuum suscipit maior est quam homo qui in auxilio alieno semper sperat et suam responsabilitatem in deos transfert. Dignitas humana in autonomia et ratione et labore consistit, non in pietate et subjectione et obedientia caeca erga narrationes non probatas. Qui suam libertatem recognoscit et ea utitur ad vitam bonam aedificandam maior est omnibus qui eam in manus alienas tradiderunt.",

    "Ignorantia timorem parit; scientia et ratio pacem pariunt et securitatem mentis et libertatem spiritus et cordis. Homo qui ignorans est de natura rerum in omnibus umbras videt et pericula fingit ubi nulla sunt nisi in mente timida. Contrarium est hominis eruditi et rationalis qui causas naturales omnium rerum intelligit et non timet quod non intelligit sed investigat cum gaudio. Scientia est lumen quod tenebras ignorantiae expellit et hominem liberum facit a servitute superstitionis et timoris irrationalis antique traditi. Qui veritatem quaerit et invenit non amplius timet obscura et incognita; lux cognitionis omnes umbras fugat et libertatem mentis dat.",

    "Veritas non quaerit angulos nec timet lucem; veritas in lumine plenissima apparet et examinationem non fugit sed invitat et gaudet de ea. Qui veritatem habet non timet quaestiones sed eas salutat tamquam occasionem confirmandi quod verum est et expellendi quod falsum est. Contrarium est mendacii et superstitionis quae tenebras quaerunt et examinationem fugiunt quia examinatio eas statim destruit et revelat. Veritas stabilis est et non mutatur cum opinione hominum sed manet qualis est etiam si nemo eam credit vel credit. Fundamentum verae cognitionis est veritas quae non fallitur et non mutat et omni examinationi resistit et ex ea fortior exit.",

    "Homo rationalis est animal; hoc ei peculiare est inter omnia animalia terrae et hoc ei honorem et responsabilitatem dat quam nemo ei auferre potest. Ratio est instrumentum quo homo naturam intelligit et leges naturales detegit et vitam suam ordinat secundum vera principia quae experientia probavit. Qui ratione utitur bene maius habet quam qui fide sola utitur, quia ratio ad veritatem ducit quae permanet et stabile est. Fides sine ratione caeca est et in errorem saepe ducit quia non distinguit inter verum et falsum sed credit quod audivit et traditum est. Ratio autem semper quaerit et dubitat et probat et solum quod probatum est credit, et hoc modo progreditur ad veritatem.",

    "Libertas mentis fundamentum est omnis progressus humani et omnis verae dignitatis humanae quam historia confirmat. Homo qui libere cogitat et libere dubitat et libere quaerit maior est quam homo qui cogitationem alienam sine examinatione accipit et repetit. Historia demonstrat quod progressus semper factus est per liberos qui quaesiverunt et dubitaverunt et contra traditionem surrexerunt cum ratione. Qui vero libertatem mentis hominibus auferre temptant hostes sunt humanitatis et progressus et veritatis per saecula omnia. Mens libera sola potest verum invenire; mens serva solum credit quod ei dicunt domini et numquam ultra eos progreditur.",

    "Natura non habet propositum conscium; natura est systema complexum in quo causae effectus producunt secundum leges stabiles et universales. Homo qui in natura propositum divinum videt proicit in naturam sua desideria et timores et non naturam videt sed speculum suarum spei. Vera intelligentia naturae exigit ut homo ponat aside sua desideria et observet et metiatur et ratiocinetur de eo quod revera videt. Tunc natura apparet in sua vera forma: pulchra et complexa et ordinata secundum leges quas ratio humana detegere et intelligere potest. Hoc est miraculum verum: non miraculum supernaturale sed miraculum comprehensibilitatis naturae per rationem humanam quod ad nos pertinet.",

    "Mors non est malum quod timendum sit sed pars naturalis vitae quam omnia viventia experiuntur absque exceptione. Homo qui mortem timet nimis non vivit plene sed semper in umbra timoris ambulat et vitam suam non fruitur ut deberet. Sapiens homo mortem acceptat tamquam naturalem finem et hoc accepto liberatur ab omni timore et vivit plene et audacter et gaude. Philosophi antiqui docuerunt quod mors nihil est ad nos quia dum nos sumus mors non est et dum mors est nos non sumus et cogitare. Hoc cogitans homo liberatur a timore mortis et potest vita sua frui sine timore vano et sine spe falsa immortalitatis.",

    "Progressus humanus factus est per scientiam et rationem et laborem, non per precem et fidem et expectationem auxilii divini quod non venit. Historia clara est in hac re: omnia quae homines meliores fecerunt inventa et artes et medicamenta et institutiones ex labore mentis humanae orta sunt. Ubi scientia et ratio floruerunt ibi progressus factus est et vita melior; ubi dogma et fides sola regnaverunt ibi stagnatio et oppressio viguerunt. Homo qui hoc intelligit scit in quem ponere fiduciam debet: non in deos qui nihil faciunt sed in rationem humanam quae omnia quae bona facta sunt fecit. Futurum quoque in ratione humana est, non in providentia divina quae non demonstrata est.",

    "Societas humana melius fundata est super legibus per consensum factis quam super mandatis diis attributis quae nemo unquam probavit. Leges humanae possunt emendari et meliorari cum experientia et ratione et circumstantiis mutantibus; leges divinae putantur immutabiles. Hoc magnum periculum est quia vitae conditiones mutantur et leges debent mutari cum eis ut iustitia vera servetur omnibus. Societas quae leges suas a voluntate divina derivat non potest eas emendare sine periculo haeresis et blasphemiae puniendae. Contrarium est societati quae leges suas ex ratione et consensu derivat: haec semper emendare et meliorare et iustam facere potest.",

    "Amor verus inter homines non eget fundamento divino ad existendum et floriendum; amor ex natura humana et experientia communi oritur. Homo qui alium amat non quia deus iubet sed quia alterius bonum sibi carum est verius et liberius amat quam qui ex mandato. Amor ex libera voluntate et libero affectu ortus purior est quam amor ex mandato et timore poenae aeternae. Societas quae amorem et compassionem ex ratione et natura humana derivat stabilior est quam quae eas ex fide sola derivat. Experientia demonstrat quod homines qui alios amant ex rationali intellectu boni publici meliores cives et amici et parentes sunt.",

    "Scientia humana progreditur semper et nova semper detegit quod antiqui non sciverunt nec scire poterant nec imaginare. Hoc demonstrat quod cognitio humana non perfecta est nec completa sed semper crescit et melioratur et corrigitur per observationem. Religio autem dicit se habere omnia responsa et veritates completas et immutabiles et finales; hoc superbia magna est et falsa. Qui credit se omnia scire nihil amplius discit et progressui intellectuali claudit viam in perpetuum. Humilitas intellectualis est virtus maxima scientis qui dicit me multa ignorare et semper paratum esse discere et corrigi.",

    "Ethica quae ex ratione et natura humana derivatur stabilior et universalior est quam ethica quae ex mandato divino soli derivatur. Ratio demonstrat quod omnes homines dolorem sentiunt et gaudium appetunt; ex hoc principio universali ethica rationalis construi potest. Mandatum divinum autem dependet a fide in deum qui mandat; qui deum non credit mandato non tenetur neque obligatur. Ethica rationalis autem omnes obligat quia ex principiis demonstrabilibus derivatur quae omnis homo ratione capax agnoscere potest. Hoc est fundamentum solidum pro ethica universali quam omnes homines, credentes et non credentes, compartiri et sequi possunt.",

    "Historia religionum demonstrat eas humanas esse in origine et evolutione, non divinas et immutabiles ab initio mundi. Dii mutantur cum culturis et temporibus; quod unus populus ut sacrum habet alter ut stultitiam vel errorem habet. Hoc relativismus religiosus demonstrat quod dei imagines sunt humanae, non realitates obiectivae in mundo existentes. Homo qui historiam religionum studet intelligit quod omnis religio incepit ut tentativum explanandi inexplicabilia et timorem ordinandi. Religio humanis necessitatibus emotionalibus et socialibus servit; scientia vero necessitatibus cognitivis et practicis servit melius.",

    "Libertas conscientiae fundamentum est omnis aliae libertatis humanae quam libertas loquendi et agendi sequuntur. Qui libere cogitare non potest non libere loqui nec agere potest; omnia alia iura ex hac prima libertate dependent logice. Historia demonstrat quod oppressores semper primo libertatem cogitandi opprimere tentaverunt quia sciverunt quod homo libere cogitans non facile in servitutem adducitur. Contra omnes qui libertatem conscientiae opprimunt stetisse semper est officium hominis rationalis et honesti et civi. Libertas cogitandi et dubitandi et quaerendi sacra est non quia deus eam dat sed quia sine ea homo non est homo sed instrumentum.",

    "Pulchritudo mundi non eget creatorem divinum ut explicetur; pulchritudo ex complexitate et ordine naturalium processuum oritur naturaliter. Crystallus pulchra est propter leges physicae quibus oritur sub condicionibus certis; flos pulcher est propter evolutionem biologicam quae eum produxit per millia annorum. Homo qui hanc pulchritudinem naturalem intelligit et appretiatur maius habet quam homo qui eam attribuit creatori solum. Scientia pulchritudinem non destruit; scientia pulchritudinem ampliat quia ostendit quot niveles ordinis et complexitatis in quaque re naturali sint. Qui naturam per scientiam intelligit plus videt et plus miratur quam qui solum superficie contentus est et ultra non quaerit.",

    "Dubium methodicum est instrumentum maximum ad veritatem inveniendam quod ratio humana habet et exercere debet. Qui nunquam dubitat nunquam errat in uno sensu sed etiam nunquam discit et nunquam veritatem novam invenit. Qui autem dubitare audet de his quae sibi tradita sunt viam aperit ad cognitionem veram et progressum intellectualem. Scientia moderna ex hoc principio orta est: dubita, observa, metiare, concludas tentative, dubita iterum et itera. Hic modus procedendi lentior est quam credere, sed ad veritatem gradatim ducit; credere celerius est sed saepe in errorem permanentem ducit.",

    "Natura hominis non determinata est ab aliquo creatore sed evoluta est per processum naturalem longum et complexum et mirabilem. Hoc non diminuit dignitatem humanam; contra, auget eam quia demonstrat quantum homo per naturalem selectionem per millia generationum consecut est. Homo ex minimis initiis per millia annorum evolutus est in animal cogitans et loquens et aedificans quod naturam ipsam intelligit. Hoc mirum est verius quam ulla fabula creationis quam homo finxit; hoc miraculum reale est quod scientia nobis demonstrat cum evidentia. Qui evolutionem intelligit maiorem admirationem habet de natura et de homine quam qui fabulam simplicem credit.",

    "Potestas politica legitima ex consensu eorum qui reguntur derivatur, non ex mandato divino vel traditione sola non examinata. Qui dicit se a deo potestatem habere falsus est et periculum est quia potestatem suam sub nomine dei abscondit et examinationi subtrahere temptit. Historia reges multos et imperatores et pontifices habet qui hoc dixerunt et per hoc nomine dei multa mala commiserunt impune. Homo qui potestatem rationali modo quaerit et exercet et reddere rationem paratus est melior est gubernator quam qui a deo se missum esse dicit. Democratia ex hoc principio nata est: potestas ex populo est et ad populum semper redire debet per electiones liberas.",

    "Memoria collectiva hominum in historia scripta et arte et philosophia et scientia servatur, non in libris sacris solis. Historia humana multo latior est quam historia religiosa; multae culturae multa docuerunt de vita et sapientia et arte vivendi et felicitate. Homo qui solum in unam traditionem religiosam totam sapientiam humanam concludi putat multum amittit et pauperes est. Sapiens homo ex omnibus traditionibus discit et ex omnibus culturis veritatem quaerit quia veritas una est quamvis multa sint itinera. Diversitas culturalis non periculum est sed divitia maxima; qui eam amplectitur et studet ditiior fit sapientia et humanitate.",

    "Futurum humanitatis in scientia et cooperatione et ratione est, non in fide et precatione et expectatione auxilii supernaturalis. Problemata quae nos premunt hodie: mutationem climatis, paupertatem, morbos, bella, solutiones habent sed solutiones scientiae et cooperationis exigunt. Qui expectat deum haec problemata solvere tempus et occasionem amittit quae non redit; homo ipse debet agere et solvere sine mora. Historia demonstrat quod homines qui agunt et cooperantur problemata magna solvere possunt; qui expectant auxilium divinum saepe nimis diu expectant. In manibus hominum futurum est; in manibus hominum solutio est; in voluntate hominum progressus est.",

    "Compassio humana naturalis est et non eget mandato divino ut explicetur vel iustificetur philosophice. Homo videns alterum dolentem naturaliter movetur ad auxilium ferendum; hoc instinctus est qui per evolutionem in specie humana factus est. Compassio ergo naturale fundamentum ethicae est, non mandatum supernum ex deo descendens per revelationem. Homo qui alii doloris auxiliatur non quia deus iubet sed quia naturaliter movetur et rationem sequitur verius et liberius agit. Ethica naturalis ex hac compassione naturali orta fortior et universalior est quam ethica ex timore sola et spe praemii orta.",

    "Quaestio de origine universi non responsum certum habet in praesenti cognitione humana, et hoc honeste agnoscendum est. Scientia dicit universum oriri ex statu quodam initiali ante quod nos nihil scimus; religio dicit deum creasse, sed hoc non probat. Sed quid creavit deum? Et quid erat ante deum? Haec quaestiones infinite regrediuntur sine fine et sine responsione satisfactoria. Melior est dicere: nescimus quod ante initium universi erat vel si initium verum sensus habet in contextu temporis ipsius universi. Humilitas intellectualis in hac re melior est quam confidentiae falsae religiosae vel scientia quae ultra sua limita ire tentat.",

    "Pax mentis non quaerenda est in fide aliena sed in cognitione vera et in rationali acceptatione eorum quae mutari non possunt a nobis. Stoici antiqui hoc docuerunt: pax mentis ex rationali ordinatione desideriorum et timoris, non ex spe vana in deos, oritur. Homo qui distinguit inter ea quae in potestate eius sunt et ea quae non sunt et acceptat quae mutari non possunt quietem consequitur. Hoc non fuga est a realitate sed acceptatio rationalis realitatis quae liberat ab angore et timorevano. Pax mentis verae non fragilis est et non dependet a fortuna vel favore deorum sed ex intus venit ex ratione et virtute.",

    "Bellum saepe in nomine religionis et dei gestum est; hoc demonstrat quam periculosum sit credere se in nomine dei agere. Qui credit se voluntatem dei exsequi nihil prohibet eum quia sibi ipse iudex est de voluntate dei et nullam examinationem patitur. Contrarium est hominis rationalis qui debet rationem reddere suorum actuum et iis qui afficiuntur et rationi ipsae semper. Historia bellorum religiosarum demonstrat quod fides in deum et voluntatem eius non sufficiens est ad pacem et iustitiam obtinendam. Pax vera ex negotiatione et ratione et iustitia et respectu mutuo oritur, non ex victoria religiosa unius super alios.",

    "Homo est animal sociale quod in communitatibus vivere debet ad florescendum in omnibus rebus. Hoc non dat aliis potestatem in mentem et cogitationem eius; homo in communitate vivere potest et debet et tamen libere cogitare et opinari. Communitates sanae non exigunt conformitatem cogitationis sed cooperationem in actionibus communibus et bonum commune quaerentes. Homo qui libere cogitat et cum aliis cooperatur in actionibus optimum habet ex utraque re et felix est. Diversitas opinionum in communitate non periculum est sed robur quia ex diversis perspectivibus meliores solutiones inveniri possunt.",

    "Philosophia est ars quaerendi veritatis per rationem sine praeiudiciis et sine revelatione et sine auctoritate externa. Philosophus verus omnia in quaestionem vocat et de nullo supponit quod certum est sine probatione per rationem et experientiam. Hoc modus procedendi lentus est et incertus saepe sed honestus est et ad veritatem gradatim ducit cum patientia. Religio contraposita philosophiae dicit: habemus veritatem revelatam; quaestiones non sunt necessariae quia omnia scimus. Sed veritas revelata non est veritas vera nisi per rationem probata; sine probatione est solum assertio credentis.",

    "Ius educationis liberae et rationalis fundamentum est societatis liberae et progressivae in omni tempore. Qui educationem dominat et ad dogma sola reducit societati nocet quia iuvenes sine ratione critica et sine capacitate quaestionandi crescunt. Educatio vera non est traditio veritatum fixarum sed traditio instrumentorum quibus veritas quaeratur per vitam. Qui discere didicit quomodo discere et quaerere et dubitare et probare multo plus habet quam qui solum multa facta memoriae mandavit. Educatio ad libertatem et autonomiam et rationem ducere debet, non ad conformitatem et obedientiam et repetitionem.",

    "Morbus non est poena divina nec instrumentum providentiae; morbus est phaenomenon naturale quod causas naturales habet. Medicina ex hac cognitione nata est et per eam multos morbos homines vincere potuerunt qui antiquis incurabiles videbantur omnino. Qui precatione et fide morbos curandos putant et medicamentis non utuntur tempus et occasionem perdunt et saepe vitam ipsam amittunt. Medicina scientia est et auxilio medico indigentibus praebere est officium sociale et morale, non actus supernaturalis. Progressus medicinae ex scientia et ratione et experimentis factus est; ex precatione sola nullus progressus venit.",

    "Ars est expressio humanitatis et non eget subiecto religioso ut sit magna et profunda et movens. Multa opera artis maxima de rebus humanis et non de rebus divinis tractant et aeque aut magis moventia et profunda sunt. Ars ex experientia humana, ex dolore et gaudio et amore et morte et spe, oritur et ad experientiam humanam loquitur directo. Homo qui artem creat de sua experientia humana verius et liberius creat quam qui solum gloriam dei quaerere iubetur. Ars humana in sua plenitudine apparet cum homo libere ex sua experientia et cognitione et imaginatione et dolore creat.",

    "Tolerantia non est virtus passiva sed activa quae exigit recognitionem dignitatis eius qui diversus est a nobis. Tolerantia rationalis dicit: etiam si tu diversus es a me in cogitationibus et moribus habes ius vivendi ut tibi placet dummodo aliis non noceas. Hoc principium non ex mandato divino sed ex ratione derivatur: si desidero libertatem meam debeo libertatem aliorum agnoscere. Qui tolerantiam solum ut mandatum dei habet et non ut principium rationale fragili fundamento utitur semper. Tolerantia vera ex recognitione mutua dignitatis humanae oritur et stabilis est quia rationali fundamento innititur.",

    "Conscientia personalis est facultas qua homo iudicat de bonitate et malitia suorum actuum propria ratione. Conscientia non est vox dei in corde hominis sed vox educationis et culturae et rationis et empathiae per vitam formatae. Homo qui contra conscientiam agit sibi ipsi nocet et communitati suae in qua vivit; qui habent conscientiam falsam mala in bona fide faciunt. Ideo educatio rationalis conscientiae est maximi momenti; non sufficiens est habere conscientiam sed habere conscientiam bene formatam. Conscientia recta ex reflexione rationali et ex cura vera pro aliis et ex experientia maturata oritur.",

    "Aequitas inter homines non ex deo sed ex ratione et empathia derivatur quam omnis homo capax est exercendi. Homo rationalis qui potest se in locum alterius ponere intelligit quod aequalitas fundamentalis omnium hominum necessaria est. Qui alios ut inferiores habet non propter rationis probationem sed propter traditionem vel praeiudicium contra rationem agit. Ratio demonstrat quod capacitas dolendi et gaudendi et cogitandi et amandi in omnibus hominibus est sine exceptione. Ex hoc sequitur aequitas fundamentalis omnium; hoc fundamentum ex ratione melius et stabilius est quam ex mandato divino.",

    "Humilitas intellectualis est conscientia limitum propriae cognitionis et voluntas discendi semper nova. Homo qui dicit se omnia scire vel habere omnia responsa superbiae vitio laborat et progressui intellectuali claudit viam firmam. Contra, homo qui agnoscit se multa ignorare et multa incerta esse aperit se ad novum et ad correctionem necessariam. Scientia ex hac humilitate crescit: scientista dicit hypothesim, probat eam, corrigit eam si probatio non confirmat et iterum incipit. Hoc modus verae cognitionis est; contrarium est dogma quod non mutatur etiam si probatio clara contra eum est.",

    "Natura demonstrat processus evolutivos qui sola causa sufficiens omnium formarum vitae in terra sunt per millia annorum. Evolutio non est theorema incerta sed factum observatum per multos modos independentes et confirmatum per scientias diversas. Qui evolutionem negat et creationem specialem credit contra evidentiam agit et scientiam reicit propter praeiudicium religiosum. Cognitio verae originis vitae in terra non diminuit vitam; contra, ostendit quam mirabilem esse processum naturalem qui nos produxit. Evolutio historia vitae in terra est; haec historia pulchrior et mirabilior est quam ulla fabula simplici creationis.",

    "Felicitas vera non in bonis externis solis nec in favore divino quaerenda est sed in vita rationali et honesta. Philosophi antiqui de hac re multa et bona dixerunt: felicitas ex virtute et sapientia et amicitia vera oritur et non a fortunis externis solis. Homo qui haec habet et pauca bona externa habet felicius vivit quam homo qui multa bona externa habet et sine virtute. Haec veritas experientia cotidiana confirmatur: divites sine amicitia vera et sine sapientia saepe infelices sunt. Pauperes cum virtute et amicitia saepe feliciores sunt; hoc sapientes per saecula observaverunt et scripsere.",

    "Ratio non est instrumentum frigidum et inhumanum sed capacitas quae, cum bene exercetur, ad compassionem et iustitiam ducit. Homo qui ratione utitur non necessario est sine sensu et sine amore; contra, ratio cum amore iuncta potentissimum instrumentum ad bonum est. Ratio sine compassione potest in crudelitatem labi; compassio sine ratione potest in errorem et in nocumentum labi. Utrumque simul: ratio et compassio, melior est quam alterum solum sine altero. Homo rationalis et compassivus est optimus civis et amicus et contributor ad bonum commune omnium.",

    "Silentium dei non est mysterium quod fide explicandum est; silentium dei est evidentia quod deus ut personna cogitans et agens non existit. Si deus omnipotens et omnisciens et benevolus existeret, cur multa mala in mundo sunt quae innocentibus nocent? Cur deus non loquitur clare et non demonstrat se omnibus hominibus sine ambiguitate? Cur innocentes et boni saepe male habent et mali saepe bene in hoc mundo? Haec quaestiones ab antiquis temporibus positae sunt et nulla responsio satisfactoria unquam data est. Melius est dicere: deus personalis ut hic descriptus non existit; bonum et malum ex causis naturalibus et humanis oritur.",

    "Experientia est magistra optima sed non sola sufficiens sine ratione ad interpretandum et intelligendum bene. Homo ex experientia discit sed experientia sine ratione in errorem saepe ducit quia experientia fallere et decipere potest. Ratio sine experientia autem in speculationem vaporosam ducit quae realitatem non tangit nec de ea vera dicit. Utrumque simul: experientia et ratio, scientiam constituunt quae mundum intelligit. Methodus scientifica ex hac conjunctione nata est et fructus eius mirabiles sunt per saecula moderna. Nulla alia methodus tot vera de mundo nobis ostendit quam haec conjunctio rationis et experientiae sistematice exercita.",

    "Creatio artis et inventio scientifica similes sunt in hoc: utraque ex mente libera et curiosa et perseverante oriuntur. Homo qui artem creat quaerit formas et harmonias et expressiones novas quae antea non erant; homo qui scientiam facit quaerit veritatem novam de natura. Uterque innovator est; uterque traditionem praeteriti accipit et ultra eam progreditur audacter. Societas quae artem et scientiam fovet societas viva et progrediens est et floritura; quae eas opprimt stagnat et deficit. Libertas creativa in arte et scientia est libertas ipsa humanitatis ad perfectionem et ad novum tendentis sine fine.",

    "Iustitia non ex vindicta oritur sed ex aequitate et reparatione et emendatione personae et systematis. Systema iuridicum quod solum punit sine consideratione causarum criminis et sine intentione emendationis inhumanum est. Homo qui crimen commisit causas habuit in historia et circumstantiis suis; causae intelligendae sunt et removendae. Poena quae solum punit et non emendat inutilis est et iustitiam non producit sed odium et recidivum. Iustitia vera exigit considerationem omnium circumstantiarum et intentionem reparationis et reconciliationis ubi possibile et aequum est.",

    "Religio pro multis hominibus consolationem et communitatem praebet; hoc non negamus nec despicimus ut verum. Sed consolatio non est idem ac veritas; communitas religiosa non est unica forma communitatis bonae et solidarum. Homo potest consolationem invenire in arte et philosophia et amicitia vera et in scientia et in natura. Nec religio necessaria est ad vitam bonam nec religio sola sufficiens est ad vitam bonam et completam. Quod necessarium est ad vitam bonam est ratio et virtus et amor verus et curiositas et humilitas intellectualis.",

    "Investigatio naturae per scientiam est una ex maximis activitatibus humanis et honorem et curam et sustentationem meretur. Scientista qui per annos laborat ad unam veritatem novam de natura inveniendam officium maximum praestat humanitati per laborem. Ex laboribus scientistorum nostrorum vitae nostrae longiores et saniores et securiores et commodiores factae sunt. Medicina, technologia, agricultura, communicatio: omnia ex scientia et ratione orta sunt et ex labore homo. Gratitudo scientistis debetur et fovendum est studium scientificum in omni societate quae progredi vult et vivere bene.",

    "Mens humana capax est cogitationum et inventionum quae universum transcendunt in quodam sensu admirabili. Intelligimus leges universales, contemplamus originem et finem universi, imaginamus quod non est et construimus quod ante non erat. Hoc maximum donum est quod evolutio nobis dedit: mentem quae ultra praesentem et localem extenditur in tempore et spatio. Hoc donum magnam responsabilitatem dat: responsabilitatem bene utendi hac capacitate ad veritatem quaerendam et bonum promovendam. Homo qui hanc capacitatem in servitium superstitionis et ignorantiae ponit contra naturam suam optimam agit.",

    "Amicitia vera inter homines diversae originis et culturae et religionis possibilis est et mirabilis et educans. Hoc demonstrat quod humanitas profundior est quam divisiones culturales et religiosas quas homines inter se posuerunt. Homo qui amicum verum habet ex alia cultura plus de humanitate communi intelligit quam homo qui solum suam culturam novit. Amicitia vera quaerit similitates sub differentiis et eas invenit quia humanitas communis omnibus est sub omnibus variationibus. Hoc fundamentum spei pro pace mundiali est: non uniformitas sed amicitia vera trans differentias et divisiones.",

    "Verba non sufficiunt; actiones quaerendae sunt qui vitam bonam demonstrant, non solum loquuntur de ea. Homo qui multa dicit de virtute et iustitia et bono sed nihil facit hypocrita est et sibi ipsi contradicit. Contra, homo qui pauca dicit sed actiones suas ad boni principia ordinat plus habet et magis credendus est. Vita honesta non in verbis consistit sed in actionibus cotidianis parvis et magnis per totam vitam. Homo qui cotidie agit ut iustus sit et compassivus et honestus, etiam si nemo laudat eum, vitam bonam plene vivit.",

    "Cooperatio inter nationes pro problematibus communibus solutione communi eget quam unilateralis actio non praebere potest. Mutatio climatis, resistentia antimicrobialis, proliferatio armorum: haec problemata unius nationis sola solutione non habent nec habere possunt. Qui nationem suam solam considerat et cooperationem internationalem reicit contra rationem agit quia problemata communia solutiones communes exigunt per definitione. Homo rationalis intelligit se esse civem non solum unius nationis sed totius humanitatis et terrae quam incolimus simul. Hoc intellectus est fundamentum spei pro meliore futuro omnium hominuum in hac terra communi.",

    "Dignitas humana non derivatur ex imagine dei in qua homo factus dicitur esse per creationem specialem. Derivatur ex capacitate cogitandi et amandi et creandi quam homo habet ex evolutione per millia generationum. Haec capacitas in omnibus hominibus est et ideo dignitas in omnibus hominibus est sine exceptione propter ullam causam. Qui dignitatem aliquorum hominum negat contra rationem agit et contra experientiam quae demonstrat omnes capacitatem dolendi habere. Fundamentum iurium humanorum ex hac dignitate universali derivatur; iura humana ex ratione fundata stabiliora et universaliora sunt.",

    "Sapientia antiqua multarum culturarum consonat in his principiis: vita bona ex virtute et ratione et moderatione oritur. Stoici Graeci, philosophi Sinenses, doctores Indici: omnes hanc sapientiam communem docuerunt, quamvis verbis diversis usi sint. Hoc demonstrat sapientiam universalem esse quam ratio humana in omnibus culturis diversis invenit per proprium iter. Hanc sapientiam universalem ex omnibus culturis colligimus et meliorem vitam ex ea aedificamus communiter. Veritas una est quamvis itinera ad eam diversa sint et per culturas et per tempora varient.",

    "Finis non iustificat media; modus quo aliquid factum est partem moralitatis eius constituit intrinsecam. Homo qui dicit se bonum finem habere et ideo malis mediis uti posse in errorem magnum et periculosum cadit. Bona media saepe ad bonos fines ducunt; mala media etiam si ad bonum finem ducunt corruptionem introducunt in processum ipsum. Historia plena est exemplis eorum qui ex bono fine mala media ussi sunt et multa mala in mundo produxerunt irreparabilia. Consistentia moralis exigit ut media quoque bona sint, non solum fines desiderati; hoc principium negligi non potest.",

    "Homo curiosus qui de natura rerum quaerit et studet vitam pleniorem et interesantiorem habet quam homo contentus. Curiositas est virtus intellectualis quae ad cognitionem et gaudium et admirationem mundi ducit per vitam totam. Mundus curiosi semper amplior est quam mundus ignavi quia curiosus semper nova detegit et nova quaerit et nova invenit. Educatio quae curiositatem fovet maximum donum dat iuvenibus pro tota vita; educatio quae curiositatem opprimet maximum malum facit. Societates quae curiositatem et investigationem fovent prosperant et progrediuntur; quae eas opprimunt stagnant et deficiunt.",

    "Persona humana est finis in se, non solum medium ad fines alienos ut instrumentum utendum. Hoc principium philosophicum derivatum ex ratione practica fundamentum est ethicae modernae et iurium humanorum. Qui alios ut media tantum habet et non ut fines in se contra dignitatem humanam agit et iniustus est. Hoc principium sive ex ratione derivatur sive ex empathia naturali idem est: homo alius non est instrumentum sed persona. Omnia iura humana ex hoc principio consequuntur; qui hoc principium agnoscit et sequitur fundamentum habet pro omni iustitia vera.",

    "Contentio inter veritatem et commodium est contentio antiqua quam omnis homo in vita sua experitur. Saepe veritatem credere incommodum est et molestum et consolatio falsa commodior et suavior apparet. Sed homo qui propter commoditatem veritatem negat deformat se ipsum et suam rationem et suam integritatem. Veritati stare etiam cum difficile et dolorosum est signum magnitudinis animae et virtutis verae. Homo qui ait: hoc verum est etiam si mihi non placet et incommodum est, maius habet quam homo qui credit solum quod sibi placet.",

    "Omnia quae incipiunt finiunt; hoc de universo quoque verum est si physica moderna recte intelligimus et acceptamus. Sed hoc finire non est malum; est pars naturae rerum et natura ipsa quam ratio intellecta. Homo qui hanc veritatem acceptat et non timet eam liberatur a timore mortis universi et potest gaudere de his quae nunc sunt praesentia. Momentum praesens reale est et pretiosum; futurum incertum est et praeteritum transivit nec redire potest. Homo sapiens in momento praesente plene vivit et gaudet de his quae habet et non in angore de fine vacuo consumit vitam suam.",

    "Responsabilitas personalis et collectiva simul necessariae sunt ad bonam et iustam societatem aedificandam. Non sufficiens est dicere: unusquisque pro se responsalis est et sibi sufficiat; societas quoque habet responsabilitatem. Et non sufficiens est dicere: societas omnia debet providere et unusquisque accipit sine labore et responsabilitate. Utrumque simul: responsabilitas personalis et solidaritas collectiva melior est quam alterum solum sine altero. Societas quae utrumque fovet et aequilibrat societatem bonam et iustam et durabiiem aedificat per tempus.",

    "Veritas saepe amara est et contra desideria nostra et contra spem nostram; nihilominus quaerenda est semper. Homo qui veritatem quaerit et invenit, etiam si amara est, in meliori statu est quam homo qui consolationem falsam habet. Quia veritas nota, etiam amara, ordinationem rectam actionum permittit; consolatio falsa ordinem falsam imponit et in errores ducit. Medicus qui veritatem de morbo patientis dicit, etiam si triste et dolorosum est, patientem melius tractat per hanc veritatem. Hoc in omnibus rebus vitae verum est: veritas, etiam amara, melius est quam ignorantia consolata et falsa.",
]

assert len(CHAPTERS) == 35, f"Esperado 35 capítulos, encontrado {len(CHAPTERS)}"
assert len(PASSAGES) == 55, f"Esperado 55 passagens, encontrado {len(PASSAGES)}"

# ═══════════════════════════════════════════════════════════════════════════════
# 1.  Atualizar t1/An/index.html — 35 capítulos
# ═══════════════════════════════════════════════════════════════════════════════
an_index = os.path.join(ROOT, 't1', 'An', 'index.html')
with open(an_index, 'r', encoding='utf-8') as f:
    content = f.read()

# Montar os <li> dos capítulos
li_items = []
for i, (title, subtitle) in enumerate(CHAPTERS, 1):
    li_items.append(
        f'      <li><a href="/t1/An/{i}/" class="flex items-start gap-3 py-3 border-b border-borda hover:text-acento transition-colors group">'
        f'<span class="font-mono text-xs text-texto-sec w-6 shrink-0 pt-0.5">{i}</span>'
        f'<span><span class="font-semibold text-texto group-hover:text-acento">{title}</span>'
        f'<span class="block text-xs text-texto-sec mt-0.5 italic">{subtitle}</span>'
        f'</span></a></li>'
    )
ul_html = '\n'.join(li_items)

# Substituir a <section aria-label="Capítulos"> inteira
old_section = re.search(
    r'<section aria-label="Capítulos">.*?</section>',
    content, re.DOTALL
)
if old_section:
    new_section = (
        '<section aria-label="Capítulos">\n'
        '      <h2 class="font-sans text-xs uppercase tracking-widest text-texto-sec mb-4">35 Capítulos</h2>\n'
        '      <ul class="space-y-0">\n'
        + ul_html + '\n'
        '      </ul>\n'
        '    </section>'
    )
    content = content[:old_section.start()] + new_section + content[old_section.end():]
    with open(an_index, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"[OK] t1/An/index.html atualizado com 35 capítulos")
else:
    print(f"[ERRO] Secção de capítulos não encontrada em t1/An/index.html")

# ═══════════════════════════════════════════════════════════════════════════════
# 2.  Atualizar t1/An/1/index.html — 55 passagens longas
# ═══════════════════════════════════════════════════════════════════════════════
an1_index = os.path.join(ROOT, 't1', 'An', '1', 'index.html')
with open(an1_index, 'r', encoding='utf-8') as f:
    content = f.read()

# Montar os <div> das passagens
divs = []
for i, text in enumerate(PASSAGES, 1):
    divs.append(
        f'      <div class="flex gap-4 py-5 border-b border-borda" id="p{i}">\n'
        f'        <a href="/t1/An/1/{i}/" class="font-mono text-xs text-texto-sec hover:text-acento shrink-0 w-6 text-right pt-0.5" aria-label="Passagem {i}">{i}</a>\n'
        f'        <p class="font-serif text-base leading-relaxed text-texto">{text}</p>\n'
        f'      </div>'
    )
divs_html = '\n'.join(divs)

old_section = re.search(
    r'<section aria-label="Passagens do capítulo 1">.*?</section>',
    content, re.DOTALL
)
if old_section:
    new_section = (
        '<section aria-label="Passagens do capítulo 1">\n\n'
        + divs_html + '\n'
        '    </section>'
    )
    content = content[:old_section.start()] + new_section + content[old_section.end():]
    with open(an1_index, 'w', encoding='utf-8') as f:
        f.write(content)
    print(f"[OK] t1/An/1/index.html atualizado com 55 passagens")
else:
    print(f"[ERRO] Secção de passagens não encontrada em t1/An/1/index.html")

print("Concluído!")
