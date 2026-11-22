import { evaluateCompletenessGate } from '../completenessGate';
import { checkDrugInteractions } from '../drugInteractions';
import { calculateAhaPreventRisk, calculateVteRisk } from '../riskCalculators';
import { Stage1Data } from '../types';

export interface IsraeliDrugItem {
  id: string;
  brandName: string;
  hebrewName: string;
  category:
    | 'ESTROGEN_TRANSDERMAL'
    | 'ESTROGEN_ORAL'
    | 'PROGESTOGEN'
    | 'COMBINED_TRANSDERMAL'
    | 'COMBINED_ORAL'
    | 'TSEC_TIBOLONE'
    | 'LOCAL_GSM_NON_HORMONAL'
    | 'LOCAL_GSM_HORMONAL'
    | 'TESTOSTERONE_HSDD'
    | 'NON_HORMONAL_VMS';
  activeIngredients: string;
  route: 'TRANSDERMAL_GEL' | 'TRANSDERMAL_PATCH' | 'ORAL' | 'INTRAUTERINE' | 'VAGINAL' | 'BEHAVIORAL';
  dosingSchedule: string;
  proportionalTierNote?: string;
  clinicalAdvantages: string;
  cautionsAndContraindications: string;
}

/**
 * פורמולריום התכשירים הזמינים והמשווקים בישראל (מאומת מול אגף הרוקחות במשרד הבריאות וקופות החולים).
 * תכשירים שאינם משווקים בישראל (כגון Sandrena, Lynkuet, Senshio/Ospemifene, Imvaggis, Evorel Sequi, Evorel 25/75, Femoston 2/10, Replens, Slynd) הוסרו.
 */
export const ISRAELI_DRUG_ARSENAL: IsraeliDrugItem[] = [
  // --- אסטרוגן עורי (ג'ל ומדבקות המשווקים בישראל) ---
  {
    id: 'estrogel',
    brandName: 'Estrogel / Oestrogel 0.06%',
    hebrewName: 'אסטרוג׳ל (ג׳ל אסטרדיול 0.06% למריחה עורית)',
    category: 'ESTROGEN_TRANSDERMAL',
    activeIngredients: '17β-Estradiol 0.06% (0.75 מ"ג אסטרדיול בכל מנת מדידה של 1.25 גרם ג׳ל – חצי סרגל / לחיצה)',
    route: 'TRANSDERMAL_GEL',
    dosingSchedule:
      'מריחה יומית על עור נקי ויבש (זרועות חיצוניות מכתף עד שורש כף יד או ירכיים פנימיות – לעולם לא על השדיים!): מנה אחת / חצי סרגל (0.75 מ"ג – נמוך), 2 מנות / סרגל מלא 2.5 גרם (1.5 מ"ג – תקני), 3–4 מנות (2.25–3.0 מ"ג – בינוני-גבוה ב-POI/RRSO).',
    proportionalTierNote:
      '1–2 מנות (0.75–1.5 מ"ג): Utrogestan 100 מ"ג רציף / 200 מ"ג ציקלי; ב-3–4 מנות (2.25–3.0 מ"ג): חובה להעלות פרוגסטוגן ל-Utrogestan 200 מ"ג רציף / 300 מ"ג ציקלי או מירנה!',
    clinicalAdvantages:
      'זהב בטיחותי: עוקף מעבר ראשון בכבד – ללא עליית סיכון ל-VTE או שבץ; גמישות טיטרציה מצוינת וללא גירוי מדבק מדבקה.',
    cautionsAndContraindications:
      'להמתין 5 דקות לייבוש ו-60 דקות ממגע עור-בעור או רחצה; ברחם שמור חובה לשלב פרוגסטוגן מותאם מינון.'
  },
  {
    id: 'evorel_patch',
    brandName: 'Evorel 50 / Evorel 100',
    hebrewName: 'מדבקות אוורל 50 / אוורל 100 (מדבקת מטריצה ניתנת לחציה)',
    category: 'ESTROGEN_TRANSDERMAL',
    activeIngredients: '17β-Estradiol transdermal matrix patch (50mcg / 100mcg per 24h)',
    route: 'TRANSDERMAL_PATCH',
    dosingSchedule:
      'הדבקה מתחת לקו המותניים (ישבן/ירך עליונה) והחלפה פעמיים בשבוע בימים קבועים. בישראל משווקים החוזקים 50 ו-100 מק"ג (מדבקת מטריצה הניתנת לגזירה באלכסון): חצי מדבקת Evorel 50 (25 מק"ג – נמוך), מדבקת Evorel 50 שלמה (תקני), מדבקה וחצי של 50 = 75 מק"ג או מדבקת Evorel 100 (בינוני-גבוה ל-POI/מנופאוזה מוקדמת).',
    proportionalTierNote:
      'במינון 75–100 מק"ג (מדבקה וחצי של 50 או Evorel 100) חובה להעלות פרוגסטוגן באופן יחסי (Utrogestan 200 מ"ג רציף / 300 מ"ג ל-12 יום או מירנה 52 מ"ג)!',
    clinicalAdvantages: 'רמות אסטרדיול יציבות לאורך היממה (יתרון מצוין במיגרנה ובשינויי מצב רוח) וללא סיכון VTE.',
    cautionsAndContraindications: 'יתכן גירוי מקומי מהדבק; עלולה להתרופף בהזעה מרובה/ג׳קוזי.'
  },

  // --- אסטרוגן פומי ---
  {
    id: 'estrofem',
    brandName: 'Estrofem 1mg / 2mg',
    hebrewName: 'אסטרופם (טבליות אסטרדיול פומי 1 מ"ג / 2 מ"ג)',
    category: 'ESTROGEN_ORAL',
    activeIngredients: '17β-Estradiol 1mg / 2mg',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום ברצף (1 מ"ג מינון רגיל-נמוך, 2 מ"ג מינון תקני-גבוה).',
    proportionalTierNote: 'ב-Estrofem 2mg ברחם שמור יש לתת פרוגסטוגן במינון מוגבר (Utrogestan 200 מ"ג רציף / 300 מ"ג ציקלי) או מירנה.',
    clinicalAdvantages: 'נוחות נטילה יומית פומית ושיפור פרופיל LDL/HDL באישה צעירה ובריאה ללא גורמי סיכון פקקתיים.',
    cautionsAndContraindications:
      'עובר מעבר ראשון בכבד: אסור בסיכון VTE, השמנה משמעותית, מיגרנה עם אאורה, היפרטריגליצרידמיה, למוטריג׳ין (מוריד רמה ב-50%!) ומעלה TBG תחת אלטרוקסין.'
  },
  {
    id: 'progynova',
    brandName: 'Progynova 2mg',
    hebrewName: 'פרוגינובה (אסטרדיול ולראט 2 מ"ג)',
    category: 'ESTROGEN_ORAL',
    activeIngredients: 'Estradiol Valerate 2mg (שקול ל-~1.5 מ"ג 17β-Estradiol)',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום (ברחם כרות, או בשילוב פרוגסטוגן מתאים ברחם שמור).',
    clinicalAdvantages: 'חלופה פומית זמינה בישראל של אסטרדיול ולראט.',
    cautionsAndContraindications: 'זהות לאסטרופם (מעבר ראשון בכבד – להימנע בסיכון VTE/כבד/למוטריג׳ין).'
  },

  // --- פרוגסטוגנים להגנה על רירית הרחם ---
  {
    id: 'utrogestan',
    brandName: 'Utrogestan 100mg / 200mg',
    hebrewName: 'אוטרוגסטן (פרוגסטרון מיקרוני זהה-ביולוגית)',
    category: 'PROGESTOGEN',
    activeIngredients: 'Micronized Progesterone 100mg / 200mg (Body-Identical)',
    route: 'ORAL',
    dosingSchedule:
      'נטילה לפני השינה על קיבה ריקה: במשטר רציף (ccHRT) 100 מ"ג כל ערב (או 200 מ"ג במינון E2 גבוה); במשטר ציקלי (sHRT) 200 מ"ג ל-12–14 יום בחודש (או 300 מ"ג במינון E2 גבוה).',
    clinicalAdvantages:
      'פרוגסטוגן הבחירה (Gold Standard): הפרופיל הבטוח ביותר לשד (ב-5 השנים הראשונות), ניטרלי לחלוטין לקרישה ולליפידים, ובעל אפקט מרגיע ומשפר שינה (GABA-A)!',
    cautionsAndContraindications:
      'התווית נגד מוחלטת באלרגיה לבוטנים או סויה (לציטין סויה בכמוסה)! עלול לגרום ישנוניות/סחרחורת בבוקר; ספיגה פומית נפגעת תחת GLP-1.'
  },
  {
    id: 'duphaston',
    brandName: 'Duphaston 10mg',
    hebrewName: 'דופסטון (דידרוגסטרון 10 מ"ג)',
    category: 'PROGESTOGEN',
    activeIngredients: 'Dydrogesterone 10mg',
    route: 'ORAL',
    dosingSchedule: '10 מ"ג ליום במשטר רציף או 10–20 מ"ג ל-14 יום בחודש במשטר ציקלי (או כחלק מ-Femoston).',
    clinicalAdvantages:
      'פרוגסטוגן רטרו-סטרואידי בעל פרופיל בטיחות מצוין לשד ולקרישה (קרוב לפרוגסטרון מיקרוני), אינו מרדים ובטוח לחלוטין באלרגיה לבוטנים/סויה!',
    cautionsAndContraindications: 'ספיגה פומית עלולה להיפגע תחת זריקות GLP-1.'
  },
  {
    id: 'mirena',
    brandName: 'Mirena 52mg IUS',
    hebrewName: 'התקן תוך-רחמי מירנה (52 מ"ג לבונורגסטרל)',
    category: 'PROGESTOGEN',
    activeIngredients: 'Levonorgestrel 52mg Intrauterine System',
    route: 'INTRAUTERINE',
    dosingSchedule:
      'תוקף להגנה על רירית הרחם כחלק מ-MHT: 5 שנים בדיוק! (גם אם למניעת הריון לבד מאושר עד 8 שנים – ב-MHT חובה להחליף כעבור 5 שנים).',
    clinicalAdvantages:
      'פתרון אידיאלי בפרי-מנופאוזה: מספק בו-זמנית אמצעי מניעה יעיל, שליטה בדימומים כבדים (HMB), והגנת רירית מעולה שאינה תלויה בהיענות יומית, ב-GLP-1 או באנזימי כבד!',
    cautionsAndContraindications:
      'לפי Red Whale קיימת ספיגה סיסטמית קלה עם עלייה קטנה בסיכון לסרטן שד בדומה לפרוגסטינים פומיים. התקני מינון נמוך (Kyleena / Janess) אינם מאושרים להגנת רירית ב-MHT!'
  },

  // --- תכשירים משולבים קבועים הזמינים בישראל (מדבקות וטבליות) ---
  {
    id: 'evorel_conti',
    brandName: 'Evorel Conti',
    hebrewName: 'אוורל קונטי (מדבקה משולבת רציפה לפוסט-מנופאוזה)',
    category: 'COMBINED_TRANSDERMAL',
    activeIngredients: 'Estradiol 50mcg + Norethisterone Acetate (NETA) 170mcg per 24h',
    route: 'TRANSDERMAL_PATCH',
    dosingSchedule:
      'החלפת מדבקה פעמיים בשבוע מתחת לקו המותניים בפוסט-מנופאוזה (>12 חודשי אל-ווסת). מדבקת מטריצה הניתנת גם לחציה במידת הצורך.',
    clinicalAdvantages:
      'מדבקה אחת משולבת (עוקפת כבד ו-GLP-1!), ללא צורך בנטילת כדור פרוגסטרון יומי וללא רכיב סויה/בוטנים.',
    cautionsAndContraindications:
      'מיועדת לפוסט-מנופאוזה (למשטר ציקלי בפרי-מנופאוזה בישראל משלבים מדבקת Evorel 50 עם פרוגסטוגן פומי ציקלי או מירנה); מכילה NETA.'
  },
  {
    id: 'femoston_family',
    brandName: 'Femoston 1/10 & Femoston Conti 1/5, 0.5/2.5 (ו-Progyluton ציקלי)',
    hebrewName: 'פמוסטון 1/10, פמוסטון קונטי (1/5, 0.5/2.5) ופרוגילוטון',
    category: 'COMBINED_ORAL',
    activeIngredients: '17β-Estradiol + Dydrogesterone (Femoston) | Estradiol Valerate 2mg + Norgestrel (Progyluton)',
    route: 'ORAL',
    dosingSchedule:
      'Femoston 1/10 (ציקלי לפרי-מנופאוזה – 28 טבליות ברצף); Femoston Conti 1/5 או 0.5/2.5 (רציף לפוסט-מנופאוזה); Progyluton (21 טבליות ציקליות של 2 מ"ג אסטרדיול ולראט, מתאים גם ב-POI).',
    clinicalAdvantages:
      'פמוסטון הוא התכשיר הפומי המשולב המועדף בזכות דידרוגסטרון (פרופיל מטבולי ושד נוח יותר מ-NETA, ללא אלרגיית בוטנים/סויה, כולל מינון אולטרה-נמוך 0.5/2.5).',
    cautionsAndContraindications: 'אסטרוגן פומי – להימנע בסיכון VTE גבוה, BMI ≥30, מיגרנה עם אאורה או למוטריג׳ין.'
  },
  {
    id: 'activelle_eviana_novofem',
    brandName: 'Activelle (1/0.5) / Eviana (0.5/0.1) / Novofem (1/1)',
    hebrewName: 'אקטיבל / אוויאנה (רציף) / נובופם (ציקלי)',
    category: 'COMBINED_ORAL',
    activeIngredients: '17β-Estradiol + Norethisterone Acetate (NETA)',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום ברצף (Eviana מינון אולטרה-נמוך 0.5 מ"ג; Activelle 1 מ"ג רציף; Novofem 1 מ"ג ציקלי).',
    clinicalAdvantages: 'שליטה מצוינת בדימומים בפוסט-מנופאוזה (NETA מייצב היטב את הרירית); Eviana מאפשרת מינון פומי אולטרה-נמוך.',
    cautionsAndContraindications: 'מתן פומי + פרוגסטין סינתטי (NETA) – אינו קו ראשון בסיכון VTE/קרדיו-וסקולרי.'
  },
  {
    id: 'angeliq',
    brandName: 'Angeliq (1mg / 2mg)',
    hebrewName: 'אנג׳ליק (אסטרדיול 1 מ"ג + דרוספירנון 2 מ"ג)',
    category: 'COMBINED_ORAL',
    activeIngredients: '17β-Estradiol 1mg + Drospirenone 2mg',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום במשטר רציף (פוסט-מנופאוזה).',
    clinicalAdvantages: 'פעילות אנטי-מינרלוקורטיקואידית ואנטי-אנדרוגנית המפחיתה אגירת נוזלים/נפיחות ותורמת לירידה קלה בל"ד.',
    cautionsAndContraindications:
      'אסור באי-ספיקת כליות / כליה בודדת / אי-ספיקת אדרנל! זהירות ומעקב אשלגן וקריאטינין בשילוב ACEi / ARB / ספירונולקטון.'
  },
  {
    id: 'duavive',
    brandName: 'Duavive (TSEC)',
    hebrewName: 'דואביב (ללא פרוגסטוגן – TSEC)',
    category: 'TSEC_TIBOLONE',
    activeIngredients: 'Conjugated Estrogens 0.45mg + Bazedoxifene 20mg',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום בפוסט-מנופאוזה (>12 חודשים מהווסת האחרונה).',
    clinicalAdvantages:
      'פתרון ייחודי לאישה עם רחם שמור ואי-סבילות קשה לכל הפרוגסטוגנים או רגישות שד – בזדוקסיפן מגן על הרירית והשד!',
    cautionsAndContraindications: 'מתן פומי (SERM + אסטרוגן) – אסור בסיכון VTE מוגבר.'
  },
  {
    id: 'livial',
    brandName: 'Livial (Tibolone 2.5mg)',
    hebrewName: 'ליביאל (טיבולון 2.5 מ"ג)',
    category: 'TSEC_TIBOLONE',
    activeIngredients: 'Tibolone 2.5mg (STEAR)',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת ביום בפוסט-מנופאוזה (>12 חודשים מהווסת האחרונה).',
    clinicalAdvantages: 'משפר גלי חום, צפיפות עצם וחשק מיני הודות לפעילות אנדרוגנית קלה ללא דימום.',
    cautionsAndContraindications:
      'אין להתחיל מעל גיל 60 (עלייה בסיכון לשבץ מוחי), אסור בסיכון VTE ואסור לאחר סרטן שד!'
  },

  // --- טיפולים לא-הורמונליים סיסטמיים הזמינים בישראל ---
  {
    id: 'veoza',
    brandName: 'Veoza 45mg (Fezolinetant)',
    hebrewName: 'ויוזה 45 מ"ג (פזולינטנט – חוסם קולטן NK3)',
    category: 'NON_HORMONAL_VMS',
    activeIngredients: 'Fezolinetant 45mg (Selective Neurokinin-3 Receptor Antagonist)',
    route: 'ORAL',
    dosingSchedule: 'טבליה אחת של 45 מ"ג פעם ביום בשעה קבועה (עם או בלי אוכל).',
    clinicalAdvantages:
      'תרופה לא-הורמונלית ייעודית הרשומה בישראל הפועלת ישירות על מרכז ויסות החום בהיפותלמוס (נוירוני KNDy) עם הפחתה מהירה ומרשימה בגלי חום כבר מהשבוע הראשון!',
    cautionsAndContraindications:
      'אזהרת כבד מעודכנת (משרד הבריאות / EMA 2025): חובה בדיקת ALT, AST ובילירובין לפני התחלה (אין להתחיל אם ALT/AST ≥ 2x ULN או בילירובין מוגבר!), ומעקב בחודשים 1, 2, 3, 6 ו-9!'
  },
  {
    id: 'venlafaxine_escitalopram',
    brandName: 'Venlafaxine XR (37.5–75mg) / Escitalopram – Cipralex (10–20mg)',
    hebrewName: 'ונלפקסין (אפקסור / ויאפקס) או אציטלופרם (ציפרלקס)',
    category: 'NON_HORMONAL_VMS',
    activeIngredients: 'Venlafaxine XR 37.5–75mg OR Escitalopram 10–20mg / Citalopram 10–20mg',
    route: 'ORAL',
    dosingSchedule: 'פעם ביום במינון נמוך (השפעה על VMS תוך 2–4 שבועות).',
    clinicalAdvantages:
      'קו ראשון מוכח ובטוח במטופלות סרטן שד הנוטלות טמוקסיפן (אינם מעכבים CYP2D6!), ומשפרים במקביל חרדה ותנודות מצב רוח.',
    cautionsAndContraindications:
      'תחת טמוקסיפן חל איסור מוחלט לרשום Paroxetine (פאקסט/סרוקסט) או Fluoxetine (פרוזק/פלוטין)! בוונלפקסין לעקוב אחר ל"ד.'
  },
  {
    id: 'gabapentin_oxybutynin',
    brandName: 'Gabapentin (300–900mg) / Oxybutynin – Novitropan (2.5–5mg)',
    hebrewName: 'גאבאפנטין (לילה) / אוקסיבוטינין (נוביטרופן / לירינל)',
    category: 'NON_HORMONAL_VMS',
    activeIngredients: 'Gabapentin 300–900mg nocte OR Oxybutynin 2.5–5mg',
    route: 'ORAL',
    dosingSchedule: 'גאבאפנטין לפני השינה בטיטרציה הדרגתית; אוקסיבוטינין 2.5–5 מ"ג.',
    clinicalAdvantages:
      'גאבאפנטין מצוין להזעות לילה קשות והפרעות שינה (בטוח בטמוקסיפן); אוקסיבוטינין יעיל להזעת יתר ולדחיפות במתן שתן.',
    cautionsAndContraindications:
      'גאבאפנטין: סחרחורת/נמנום; אוקסיבוטינין: יובש בפה ולהימנע מעל גיל 65 (עומס אנטי-כולינרגי).'
  },
  {
    id: 'cbt_hypnosis',
    brandName: 'CBT (MENOS Protocol) & Clinical Hypnosis',
    hebrewName: 'טיפול קוגניטיבי-התנהגותי ייעודי (CBT-MENOS) והיפנוזה קלינית',
    category: 'NON_HORMONAL_VMS',
    activeIngredients: 'פרוטוקול מובנה בן 4–6 מפגשים + התאמות אורח חיים',
    route: 'BEHAVIORAL',
    dosingSchedule: 'תוכנית בת 4–6 שבועות (פרונטלית או עצמית מודרכת).',
    clinicalAdvantages: 'מפחית ב-50% את מידת ההפרעה התפקודית של גלי החום ומשפר שינה – אפס תופעות לוואי.',
    cautionsAndContraindications: 'ללא התוויות נגד; ניתן לשלב עם כל טיפול תרופתי.'
  },

  // --- תכשירים מקומיים מופרדים ל-GSM הזמינים בישראל (לחות בנפרד מאינטררוזה ואסטרוגן נרתיקי) ---
  {
    id: 'vaginal_moisturizers',
    brandName: 'Gynomunal / Vagisan / Multi-Gyn LiquiGel + Lubricants',
    hebrewName: 'תכשירי לחות נרתיקיים (גינומונל / ואגיזן / מולטי-ג׳ין) + חומרי סיכה',
    category: 'LOCAL_GSM_NON_HORMONAL',
    activeIngredients: 'Hyaluronic Acid / Liposomal / Lactic Acid vaginal moisturizers + Water/Silicone lubricants',
    route: 'VAGINAL',
    dosingSchedule: 'תכשיר לחות 2–3 פעמים בשבוע בקביעות + חומר סיכה בכל מגע מיני.',
    clinicalAdvantages:
      '100% לא-הורמונלי, בטוח לחלוטין בכל מצב (לרבות סרטן שד ומעכבי ארומטאז), וניתן לשילוב חופשי עם אסטרוגן נרתיקי או אינטררוזה!',
    cautionsAndContraindications: 'להעדיף מוצרים איזואוסמולריים ב-pH נרתיקי חומצי ללא פראבנים/גליצרין מגרה.'
  },
  {
    id: 'vagifem_ovestin',
    brandName: 'Vagifem 10mcg / Ovestin 0.1% Cream',
    hebrewName: 'אסטרוגן נרתיקי מקומי (וגיפם 10 מק"ג / קרם אובסטין 0.1%)',
    category: 'LOCAL_GSM_HORMONAL',
    activeIngredients: 'Estradiol 10mcg vaginal tablets (Vagifem) | Estriol 0.1% vaginal cream (Ovestin)',
    route: 'VAGINAL',
    dosingSchedule: 'פעם ביום לשבועיים (העמסה), ולאחר מכן פעמיים בשבוע בקביעות לאורך שנים.',
    clinicalAdvantages:
      'יעילות מקומית מצוינת ליובש, דיספראוניה ומניעת דלקות שתן חוזרות; ספיגה סיסטמית זניחה וללא צורך בפרוגסטוגן!',
    cautionsAndContraindications:
      'תחת מעכבי ארומטאז בסרטן שד – קו ראשון לחות לא-הורמונלית, ואם נכשל נדרש תיאום מתועד עם האונקולוג/ית.'
  },
  {
    id: 'intrarosa',
    brandName: 'Intrarosa 6.5mg (Prasterone / DHEA)',
    hebrewName: 'אינטררוזה (פראסטרון / DHEA נרתיקי 6.5 מ"ג)',
    category: 'LOCAL_GSM_HORMONAL',
    activeIngredients: 'Prasterone (DHEA) 6.5mg vaginal pessary',
    route: 'VAGINAL',
    dosingSchedule: 'פתילה נרתיקית אחת פעם ביום לפני השינה (בפוסט-מנופאוזה).',
    clinicalAdvantages:
      'מומר תוך-תאית (Intracrinology) לאסטרוגן ואנדרוגן ברקמת הנרתיק בלבד ללא עלייה ברמות ההורמונים בדם – משפר יובש וכאב ביחסים.',
    cautionsAndContraindications: 'אינו מיועד לנשים עם היסטוריה של סרטן שד; מיועד לפוסט-מנופאוזה.'
  },

  // --- טיפול נפרד ב-HSDD (טסטוסטרון עורי נשי – שלב שני במעקב לאחר מיצוי E2 + GSM) ---
  {
    id: 'testosterone_hsdd',
    brandName: 'AndroGel 50mg / Testomax (Off-Label Female Dose – Stage 3 Follow-Up)',
    hebrewName: 'טסטוסטרון עורי במינון נשי פיזיולוגי (אנדרוג׳ל / טסטומקס – ל-HSDD במעקב)',
    category: 'TESTOSTERONE_HSDD',
    activeIngredients: 'Testosterone Gel 1% (~5 מ"ג/יום – כ-1/10 משקיק של 50 מ"ג, בהתאמה נשית Off-label בישראל)',
    route: 'TRANSDERMAL_GEL',
    dosingSchedule:
      'טיפה בגודל אפונה על הירך החיצונית/שוק תחתונה (שקיק 50 מ"ג מספיק ל-8–10 ימים) – ניתן כניסיון של 3–6 חודשים במעקב (שלב 3) רק אם HSDD נמשך למרות איזון אסטרוגן עורי וטיפול ב-GSM!',
    clinicalAdvantages:
      'ההתוויה המבוססת היחידה (NICE 2024 / BMS / IMS): הפרעת חשק מיני ירוד הגורמת מצוקה (HSDD) שלא חלפה לאחר מיצוי אסטרוגן סיסטמי וטיפול מקומי ב-GSM.',
    cautionsAndContraindications:
      'אין תכשיר טסטוסטרון ייעודי רשום לנשים בישראל ולכן ניתן במינון מופחת Off-label עם ניטור Total Testosterone ו-SHBG בבסיס, כעבור 3–6 שבועות וכל 6–12 חודשים.'
  }
];

// סינון קשיח של פורמולריום התרופות כך שיוצגו אך ורק תכשירים מתאימים שלא נפסלו רפואית עבור המטופלת!
export function getEligibleArsenalForPatient(
  data: Stage1Data,
  options?: { includeStage3FollowUpDrugs?: boolean }
): IsraeliDrugItem[] {
  const gate = evaluateCompletenessGate(data);
  const vte = calculateVteRisk(data);
  const prevent = calculateAhaPreventRisk(data);
  const interactions = checkDrugInteractions(data);

  const mhtBlocked = gate.systemicMhtContraindicated || prevent.mhtTrafficLight === 'RED';
  const mandatoryTransdermal =
    vte.mandatoryTransdermal ||
    data.bmi >= 30 ||
    data.medicalHistory.migraineWithAura ||
    data.medicalHistory.hypertriglyceridemiaOver200 ||
    data.medicalHistory.fattyLiverOrGallstones ||
    data.medicalHistory.malabsorptionOrBariatricSurgery ||
    interactions.some((i) => i.forcesTransdermalEstrogen) ||
    data.age >= 60 ||
    prevent.mhtTrafficLight === 'POST_EVENT' ||
    data.medicalHistory.diabetesStatus === 'DIABETES' ||
    data.medicalHistory.hypertensionStatus === 'UNCONTROLLED';

  const liverBlocked = data.medicalHistory.activeLiverDiseaseOrPorphyria || data.lftStatus === 'ABNORMAL';
  const ckdOrAceArb =
    data.medicalHistory.chronicKidneyDiseaseOrSolitaryKidney ||
    data.medications.takingAceArbOrPotassiumSparing;
  const isPostmenopausalOver1Year =
    data.cyclePattern === 'AMENORRHEA_OVER_12_MONTHS' || data.monthsSinceLastPeriod >= 12 || data.hadBsoOrRrso;

  // פסילה קשיחה חלה רק על תכשירים שהופסקו בשל תופעות לוואי / אי-סבילות / אלרגיה (ולא בשל תגובה חלקית בלבד במינון קבוע!)
  const hardDisqualifiedKeys = new Set(
    data.preferences.priorFailedTreatments
      .filter((f) => f.stopReasonCategory !== 'SUBOPTIMAL_EFFICACY')
      .map((f) => f.treatmentKey)
  );

  return ISRAELI_DRUG_ARSENAL.filter((item) => {
    // 1. אם MHT סיסטמי אסור – סנן את כל התכשירים ההורמונליים הסיסטמיים
    if (
      mhtBlocked &&
      ['ESTROGEN_TRANSDERMAL', 'ESTROGEN_ORAL', 'PROGESTOGEN', 'COMBINED_TRANSDERMAL', 'COMBINED_ORAL', 'TSEC_TIBOLONE'].includes(
        item.category
      )
    ) {
      return false;
    }

    // 2. אם חובה מתן עורי – סנן כל אסטרוגן פומי ותכשירים משולבים פומיים/טיבולון
    if (mandatoryTransdermal && ['ESTROGEN_ORAL', 'COMBINED_ORAL', 'TSEC_TIBOLONE'].includes(item.category)) {
      return false;
    }

    // 3. אם כריתת רחם ללא אנדומטריוזיס – אין צורך להציג פרוגסטוגנים או משולבים עם פרוגסטין
    const needsProg = !data.hadHysterectomy || data.medicalHistory.hadEndometriosis || Boolean(data.cervixConserved);
    if (!needsProg && ['PROGESTOGEN', 'COMBINED_TRANSDERMAL', 'COMBINED_ORAL'].includes(item.category)) {
      return false;
    }

    // 3ב. Evorel Conti (מדבקה משולבת רציפה) מיועדת לפוסט-מנופאוזה בלבד (>12 חודשים מהווסת)
    if (item.id === 'evorel_conti' && !isPostmenopausalOver1Year) {
      return false;
    }

    // 4. אלרגיה לבוטנים/סויה או אי-סבילות לאוטרוגסטן -> סנן אוטרוגסטן
    if (
      item.id === 'utrogestan' &&
      (data.medicalHistory.peanutOrSoyAllergy || hardDisqualifiedKeys.has('UTROGESTAN_ORAL'))
    ) {
      return false;
    }

    // 5. רגישות לדבק מדבקות או פריחה ממדבקות -> סנן מדבקות
    if (
      item.route === 'TRANSDERMAL_PATCH' &&
      (data.medicalHistory.patchAdhesiveSensitivity || hardDisqualifiedKeys.has('EVOREL_PATCH'))
    ) {
      return false;
    }

    // 6. כליה בודדת / CKD / ACEi-ARB -> סנן Angeliq
    if (item.id === 'angeliq' && ckdOrAceArb) {
      return false;
    }

    // 7. ליביאל מעל גיל 60 או פחות משנה מהווסת
    if (item.id === 'livial' && (data.age >= 60 || data.monthsSinceLastPeriod < 12)) {
      return false;
    }

    // 8. מחלת כבד או תפקודי כבד חריגים -> סנן ויוזה
    if (item.id === 'veoza' && (liverBlocked || hardDisqualifiedKeys.has('VEOZA_NK3'))) {
      return false;
    }

    // 9. סרטן שד / מעכבי ארומטאז / טמוקסיפן -> סנן Intrarosa וטסטוסטרון
    if (
      (data.medicalHistory.breastCancerHistory ||
        data.medications.takingTamoxifen ||
        data.medications.takingAromataseInhibitors) &&
      (item.id === 'intrarosa' || item.id === 'testosterone_hsdd')
    ) {
      return false;
    }
    if (data.medications.takingAromataseInhibitors && item.id === 'vagifem_ovestin') {
      return false;
    }

    // 10. טסטוסטרון עורי מיועד לשלב המעקב (שלב 3) לאחר מיצוי אסטרוגן + GSM, ולא כקו ראשון בשלב 2!
    if (item.id === 'testosterone_hsdd') {
      if (liverBlocked || !options?.includeStage3FollowUpDrugs) {
        return false;
      }
    }

    // 11. סינון תכשירים שנפסלו בשל אי-סבילות / תופעות לוואי קשות בעבר
    if (item.id === 'femoston_family' && hardDisqualifiedKeys.has('ORAL_FEMOSTON')) return false;
    if (item.id === 'activelle_eviana_novofem' && hardDisqualifiedKeys.has('ORAL_COMBINED_NETA')) return false;
    if (item.id === 'mirena' && hardDisqualifiedKeys.has('MIRENA_IUS')) return false;
    if (item.id === 'estrogel' && hardDisqualifiedKeys.has('ESTROGEL_GEL')) {
      return false;
    }
    if (item.id === 'venlafaxine_escitalopram' && hardDisqualifiedKeys.has('SSRI_SNRI')) return false;

    return true;
  });
}
