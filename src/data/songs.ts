import type { Song } from '../types';
import { parseSongLines } from '../utils/songParser';
import { HD_ARTWORK_BY_ID } from './hdArtwork';

const RAW_SONGS_TEXT = `
מה יהיה מחר - פאר טסי - https://app.karaokevideo.co.il/download/?id=61832A | תמונה: https://www.karaoke.co.il/prdPics/61832A_751076_plbclip_pic.jpg
סיבת הסיבות - ישי ריבו - https://app.karaokevideo.co.il/download/?id=60825A | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/d9/67/4f/d9674f40-964e-6041-45cc-45558c142cf7/196006210779.jpg/600x600bb.jpg
תמיד אוהב אותי - ששון איפרם שאולוב - https://app.karaokevideo.co.il/download/?id=61859A | תמונה: https://www.karaoke.co.il/prdPics/61859A_518746_plbclip_pic.jpg
יש לך אותך - מירי מסיקה ומיקה משה - https://app.karaokevideo.co.il/download/?id=60579A | תמונה: https://www.karaoke.co.il/prdPics/60579A_195307_plbclip_pic.jpg
שכחתי מזמן - אייל גולן - https://app.karaokevideo.co.il/download/?id=61730A | תמונה: https://www.karaoke.co.il/prdPics/61730A_944010_plbclip_pic.jpg
אחרי הנצח - פאר טסי - https://app.karaokevideo.co.il/download/?id=61292A | תמונה: https://www.karaoke.co.il/prdPics/61292A_111201_plbclip_pic.jpg
טודו בום - סטטיק ובן אל תבורי - https://app.karaokevideo.co.il/download/?id=58944 | תמונה: https://www.karaoke.co.il/prdPics/58944_plbclip_pic.jpg
עוף מוזר - פאר טסי - https://app.karaokevideo.co.il/download/?id=62048A | תמונה: https://www.karaoke.co.il/prdPics/62048A_182276_plbclip_pic.jpg
כולם גנבים - אושר כהן - https://app.karaokevideo.co.il/download/?id=62194A | תמונה: https://www.karaoke.co.il/prdPics/62194A_195294_plbclip_pic.jpg
כולי תפילה - עדן חסון & מידד טסה - https://app.karaokevideo.co.il/download/?id=62322A | תמונה: https://www.karaoke.co.il/prdPics/62322A_189070_plbclip_pic.jpg
בריידזילה - נועה קירל - https://app.karaokevideo.co.il/download/?id=62138A | תמונה: https://www.karaoke.co.il/prdPics/62138A_177491_plbclip_pic.jpg
נח - מתי כספי - https://app.karaokevideo.co.il/download/?id=1902 | תמונה: https://www.karaoke.co.il/prdPics/1902_plbclip_pic.jpg
קרן שמש - בניה ברבי - https://app.karaokevideo.co.il/download/?id=61217A | תמונה: https://www.karaoke.co.il/prdPics/61217A_951528_plbclip_pic.jpg
עיר נמל - אייל גולן - https://app.karaokevideo.co.il/download/?id=61392A | תמונה: https://www.karaoke.co.il/prdPics/61392A_101879_plbclip_pic.jpg
אהבת השם - בן צור - https://app.karaokevideo.co.il/download/?id=62277A | תמונה: https://www.karaoke.co.il/prdPics/62277A_842483_plbclip_pic.jpg
איך שהיא רוקדת - עדן חסון & אופק אדנק מארחים את אגם בוחבוט - https://app.karaokevideo.co.il/download/?id=62287A | תמונה: https://www.karaoke.co.il/prdPics/62287A_175002_plbclip_pic.jpg
זה מתחיל בצעד - עדי אברהמי - https://app.karaokevideo.co.il/download/?id=60900A | תמונה: https://www.karaoke.co.il/prdPics/60900A_114298_plbclip_pic.jpg
זהב - סטטיק ובן אל תבורי - https://app.karaokevideo.co.il/download/?id=58730 | תמונה: https://www.karaoke.co.il/prdPics/58730_plbclip_pic.jpg
רולקס וקסקט - עדן בן זקן - https://app.karaokevideo.co.il/download/?id=62169A | תמונה: https://www.karaoke.co.il/prdPics/62169A_967325_plbclip_pic.jpg
שונא את תל אביב - אושר כהן - https://app.karaokevideo.co.il/download/?id=62215A | תמונה: https://www.karaoke.co.il/prdPics/62215A_164029_plbclip_pic.jpg
שבט אחים ואחיות - שבט אחים ואחיות - https://app.karaokevideo.co.il/download/?id=59812 | תמונה: https://www.karaoke.co.il/prdPics/59812_576337_plbclip_pic.jpg
06 - איתי לוי - https://app.karaokevideo.co.il/download/?id=62246A | תמונה: https://www.karaoke.co.il/prdPics/62246A_879796_plbclip_pic.jpg
ילדה מטורפת - בר צברי - https://app.karaokevideo.co.il/download/?id=62372A | תמונה: https://www.karaoke.co.il/prdPics/62372A_182299_plbclip_pic.jpg
הלוואי - חנן בן ארי& פאר טסי - https://app.karaokevideo.co.il/download/?id=62342A | תמונה: https://www.karaoke.co.il/prdPics/62342A_528428_plbclip_pic.jpg
יש בך - מתוך ""My פסטיגל" - My פסטיגל - 2020 - https://app.karaokevideo.co.il/download/?id=60640A | תמונה: https://www.karaoke.co.il/prdPics/60640A_590868_plbclip_pic.jpg
ריו דה ז'נרו - עומר אדם - https://app.karaokevideo.co.il/download/?id=62271A | תמונה: https://www.karaoke.co.il/prdPics/62271A_492307_plbclip_pic.jpg
הילדה הכי יפה בגן - נורית גלרון - https://app.karaokevideo.co.il/download/?id=13016 | תמונה: https://www.karaoke.co.il/prdPics/13016_plbclip_pic.jpg
כל העיר שלנו - פאר טסי ועדן בן זקן - https://app.karaokevideo.co.il/download/?id=58434 | תמונה: https://www.karaoke.co.il/prdPics/58434_plbclip_pic.jpg
השפן הקטן - נירה רבינוביץ' - https://app.karaokevideo.co.il/download/?id=13006 | תמונה: https://www.karaoke.co.il/prdPics/13006_plbclip_pic.jpg
רוז - פאר טסי - https://app.karaokevideo.co.il/download/?id=61825A | תמונה: https://www.karaoke.co.il/prdPics/61825A_305331_plbclip_pic.jpg
מחרוזת זוהר ארגוב - היוצרים - https://app.karaokevideo.co.il/download/?id=62303A | תמונה: https://www.karaoke.co.il/prdPics/62303A_180760_plbclip_pic.jpg
היא רק רוצה לרקוד - משה פרץ ועומר אדם - https://app.karaokevideo.co.il/download/?id=57990 | תמונה: https://www.karaoke.co.il/prdPics/57990_plbclip_pic.jpg
מישהו שמזכיר אותי - עומר אדם - https://app.karaokevideo.co.il/download/?id=62211A | תמונה: https://www.karaoke.co.il/prdPics/62211A_868257_plbclip_pic.jpg
03 - איתי לוי - https://app.karaokevideo.co.il/download/?id=62243A | תמונה: https://www.karaoke.co.il/prdPics/62243A_111272_plbclip_pic.jpg
כמו בריו - אגם בוחבוט - https://app.karaokevideo.co.il/download/?id=58127 | תמונה: https://www.karaoke.co.il/prdPics/58127_plbclip_pic.jpg
08 - איתי לוי - https://app.karaokevideo.co.il/download/?id=62248A | תמונה: https://www.karaoke.co.il/prdPics/62248A_342715_plbclip_pic.jpg
יש לי אותך - נסרין קדרי - https://app.karaokevideo.co.il/download/?id=59967 | תמונה: https://www.karaoke.co.il/prdPics/59967_195340_plbclip_pic.jpg
להינשא הלילה - עומר אדם - https://app.karaokevideo.co.il/download/?id=62198A | תמונה: https://www.karaoke.co.il/prdPics/62198A_113277_plbclip_pic.jpg
ברבי - סטטיק ובן אל תבורי - https://app.karaokevideo.co.il/download/?id=58159 | תמונה: https://www.karaoke.co.il/prdPics/58159_plbclip_pic.jpg
תחזור בשלום - אורן כהן - https://app.karaokevideo.co.il/download/?id=61565A | תמונה: https://www.karaoke.co.il/prdPics/61565A_176923_plbclip_pic.jpg
לעוף - נועה קירל והראל סקעת - https://app.karaokevideo.co.il/download/?id=60636A | תמונה: https://www.karaoke.co.il/prdPics/60636A_135821_plbclip_pic.jpg
מחזיק לך את היד - אייל גולן - https://app.karaokevideo.co.il/download/?id=62299A | תמונה: https://www.karaoke.co.il/prdPics/62299A_322409_plbclip_pic.jpg
01 - איתי לוי - https://app.karaokevideo.co.il/download/?id=62241A | תמונה: https://www.karaoke.co.il/prdPics/62241A_183864_plbclip_pic.jpg
אני בוכה - איתי לוי - https://app.karaokevideo.co.il/download/?id=61947A | תמונה: https://www.karaoke.co.il/prdPics/61947A_104500_plbclip_pic.jpg
זן נדיר - אושר כהן - https://app.karaokevideo.co.il/download/?id=62310A | תמונה: https://www.karaoke.co.il/prdPics/62310A_471066_plbclip_pic.jpg
אין לי מקום אחר - איתי לוי - https://app.karaokevideo.co.il/download/?id=61578A | תמונה: https://www.karaoke.co.il/prdPics/61578A_120420_plbclip_pic.jpg
עשר רמות מעליו - אודיה - https://app.karaokevideo.co.il/download/?id=62290A | תמונה: https://www.karaoke.co.il/prdPics/62290A_212693_plbclip_pic.jpg
מחרוזת בואו נשיר - ישראל דיין - https://app.karaokevideo.co.il/download/?id=60622A | תמונה: https://www.karaoke.co.il/prdPics/60622A_169257_plbclip_pic.jpg
אבא - בן צור - https://app.karaokevideo.co.il/download/?id=61618A | תמונה: https://www.karaoke.co.il/prdPics/61618A_832341_plbclip_pic.jpg
גן עדן - אגם בוחבוט - https://app.karaokevideo.co.il/download/?id=62052A | תמונה: https://www.karaoke.co.il/prdPics/62052A_171311_plbclip_pic.jpg
אנשים טובים - נעמי שמר - https://app.karaokevideo.co.il/download/?id=59568 | תמונה: https://www.karaoke.co.il/prdPics/59568_116223_plbclip_pic.jpg
יש בך הכל - עקיבא - https://app.karaokevideo.co.il/download/?id=61212A | תמונה: https://www.karaoke.co.il/prdPics/61212A_158978_plbclip_pic.jpg
אבי הטחול - רואי אדם - https://app.karaokevideo.co.il/download/?id=62370A | תמונה: https://www.karaoke.co.il/prdPics/62370A_211476_plbclip_pic.jpg
דרך השלום (רמיקס) - פאר טסי - https://app.karaokevideo.co.il/download/?id=57767 | תמונה: https://www.karaoke.co.il/prdPics/57767_plbclip_pic.jpg
דרך השלום - פאר טסי - https://app.karaokevideo.co.il/download/?id=57607 | תמונה: https://www.karaoke.co.il/prdPics/57767_plbclip_pic.jpg
אם תרצי - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=60347A | תמונה: https://www.karaoke.co.il/prdPics/60347A_167694_plbclip_pic.jpg
נדנדה - אודיה - https://app.karaokevideo.co.il/download/?id=62284A | תמונה: https://www.karaoke.co.il/prdPics/62284A_154536_plbclip_pic.jpg
יש בי אהבה - אריק איינשטיין - https://app.karaokevideo.co.il/download/?id=57258 | תמונה: https://www.karaoke.co.il/prdPics/57258_plbclip_pic.jpg
מלכה - נרקיס - https://app.karaokevideo.co.il/download/?id=61166A | תמונה: https://www.karaoke.co.il/prdPics/61166A_106510_plbclip_pic.jpg
עניין של זמן - גידי גוב - https://app.karaokevideo.co.il/download/?id=4307 | תמונה: https://www.karaoke.co.il/prdPics/4307_plbclip_pic.jpg
משפחה וכבוד - עומר אדם - https://app.karaokevideo.co.il/download/?id=62203A | תמונה: https://www.karaoke.co.il/prdPics/62203A_169166_plbclip_pic.jpg
משפחה וכבוד - עומר אדם - https://app.karaokevideo.co.il/download/?id=62203A | תמונה: https://www.karaoke.co.il/prdPics/62203A_169166_plbclip_pic.jpg
קרמלה - משה פרץ - https://app.karaokevideo.co.il/download/?id=58853 | תמונה: https://www.karaoke.co.il/prdPics/58853_plbclip_pic.jpg
מהפכה של שמחה - ליאור נרקיס ועומר אדם - https://app.karaokevideo.co.il/download/?id=57532 | תמונה: https://www.karaoke.co.il/prdPics/57532_plbclip_pic.jpg
תתארו לכם - שלמה ארצי - https://app.karaokevideo.co.il/download/?id=8313 | תמונה: https://www.karaoke.co.il/prdPics/8313_482856_plbclip_pic.jpg
לרקוד כל יום - שילה אליה - https://app.karaokevideo.co.il/download/?id=62319A | תמונה: https://www.karaoke.co.il/prdPics/62319A_213220_plbclip_pic.jpg
שבורי לב - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=60532A | תמונה: https://www.karaoke.co.il/prdPics/60532A_266235_plbclip_pic.jpg
2 דקות - אייל גולן - https://app.karaokevideo.co.il/download/?id=61705A | תמונה: https://www.karaoke.co.il/prdPics/61705A_165362_plbclip_pic.jpg
קחי לך - ריטה ומשי קלינשטיין - https://app.karaokevideo.co.il/download/?id=59098 | תמונה: https://www.karaoke.co.il/prdPics/59098_806553_plbclip_pic.jpg
אלבי - עומר אדם - https://app.karaokevideo.co.il/download/?id=62204A | תמונה: https://www.karaoke.co.il/prdPics/62204A_796102_plbclip_pic.jpg
מלכת הדור - עומר אדם - https://app.karaokevideo.co.il/download/?id=62012A | תמונה: https://www.karaoke.co.il/prdPics/62012A_819561_plbclip_pic.jpg
לילות יפים - עומר אדם & רואי אדם & גל אדם - https://app.karaokevideo.co.il/download/?id=62268A | תמונה: https://www.karaoke.co.il/prdPics/62268A_109630_plbclip_pic.jpg
הללויה - גלי עטרי ועדן בן זקן - https://app.karaokevideo.co.il/download/?id=59292 | תמונה: https://www.karaoke.co.il/prdPics/59292_188953_plbclip_pic.jpg
בננות - סטטיק ובן אל תבורי - https://app.karaokevideo.co.il/download/?id=59909 | תמונה: https://www.karaoke.co.il/prdPics/59909_633226_plbclip_pic.jpg
לופ שלא נגמר - עדן בן זקן - https://app.karaokevideo.co.il/download/?id=62308A | תמונה: https://www.karaoke.co.il/prdPics/62308A_655413_plbclip_pic.jpg
בלדה לסוכן כפול - משינה - https://app.karaokevideo.co.il/download/?id=1404 | תמונה: https://www.karaoke.co.il/prdPics/1404_plbclip_pic.jpg
בשנה הבאה - אילנית - https://app.karaokevideo.co.il/download/?id=57243 | תמונה: https://www.karaoke.co.il/prdPics/57243_plbclip_pic.jpg
אהבת חיי - רואי אדם - https://app.karaokevideo.co.il/download/?id=62269A | תמונה: https://www.karaoke.co.il/prdPics/62269A_109219_plbclip_pic.jpg
להאמין - דולי ופן & עידן רייכל - https://app.karaokevideo.co.il/download/?id=60893A | תמונה: https://www.karaoke.co.il/prdPics/60893A_175013_plbclip_pic.jpg
לראות את האור - אפרת גוש - https://app.karaokevideo.co.il/download/?id=7915 | תמונה: https://www.karaoke.co.il/prdPics/7915_198932_plbclip_pic.jpg
תקופה חרא - עומר אדם - https://app.karaokevideo.co.il/download/?id=62202A | תמונה: https://www.karaoke.co.il/prdPics/62202A_162781_plbclip_pic.jpg
רוצי ילדה - אודיה - https://app.karaokevideo.co.il/download/?id=62382A | תמונה: https://www.karaoke.co.il/prdPics/62382A_768722_plbclip_pic.jpg
רגע - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=59594 | תמונה: https://www.karaoke.co.il/prdPics/59594_142940_plbclip_pic.jpg
פרחים מנייר - אייל גולן - https://app.karaokevideo.co.il/download/?id=62297A | תמונה: https://www.karaoke.co.il/prdPics/62297A_196059_plbclip_pic.jpg
להשתטות - עומר אדם - https://app.karaokevideo.co.il/download/?id=62214A | תמונה: https://www.karaoke.co.il/prdPics/62214A_967445_plbclip_pic.jpg
ילדה סוכר - מוקי - https://app.karaokevideo.co.il/download/?id=4002 | תמונה: https://www.karaoke.co.il/prdPics/4002_plbclip_pic.jpg 
מלנכוליה - אייל גולן - https://app.karaokevideo.co.il/download/?id=62234A | תמונה: https://www.karaoke.co.il/prdPics/62234A_111074_plbclip_pic.jpg 
מסיבה עם פפיון - אייל גולן & ליאור נרקיס - https://app.karaokevideo.co.il/download/?id=61085A | תמונה: https://www.karaoke.co.il/prdPics/61085A_548818_plbclip_pic.jpg
קוביות - סטטיק ובן אל תבורי עם אנה זק - https://app.karaokevideo.co.il/download/?id=60513A | תמונה: https://www.karaoke.co.il/prdPics/60513A_134343_plbclip_pic.jpg
יו יה - כוורת - https://app.karaokevideo.co.il/download/?id=8010 | תמונה: https://www.karaoke.co.il/prdPics/8010_plbclip_pic.jpg
צר לי צ'רלי - קרולינה - https://app.karaokevideo.co.il/download/?id=56160 | תמונה: https://www.karaoke.co.il/prdPics/56160_plbclip_pic.jpg
חרבו דרבו - נס וסטילה - https://app.karaokevideo.co.il/download/?id=61568A | תמונה: https://www.karaoke.co.il/prdPics/61568A_675315_plbclip_pic.jpg
ימים טובים - אייל גולן - https://app.karaokevideo.co.il/download/?id=60769A | תמונה: https://www.karaoke.co.il/prdPics/60769A_191637_plbclip_pic.jpg
אהבה בקרטונים - אייל גולן - https://app.karaokevideo.co.il/download/?id=61966A | תמונה: https://www.karaoke.co.il/prdPics/61966A_160286_plbclip_pic.jpg
נסחפת כמו ילדה - אייל גולן - https://app.karaokevideo.co.il/download/?id=58822 | תמונה: https://www.karaoke.co.il/prdPics/58822_plbclip_pic.jpg
בגלל הרוח - שלומי שבת - https://app.karaokevideo.co.il/download/?id=4501 | תמונה: https://www.karaoke.co.il/prdPics/4501_plbclip_pic.jpg
אם אתה בסביבה - ליאור פרחי - https://app.karaokevideo.co.il/download/?id=58469 | תמונה: https://www.karaoke.co.il/prdPics/58469_plbclip_pic.jpg
נערה ממש אוצר - אריס סאן - https://app.karaokevideo.co.il/download/?id=1901 | תמונה: https://www.karaoke.co.il/prdPics/1901_607256_plbclip_pic.jpg
הזמנה לחתונה - אורי בנאי - https://app.karaokevideo.co.il/download/?id=8512 | תמונה: https://www.karaoke.co.il/prdPics/8512_134474_plbclip_pic.jpg
המיסטיקנים הסינים -רמיקס - Dj Yaniv O - נורית גלרון - https://app.karaokevideo.co.il/download/?id=56955 | תמונה: https://www.karaoke.co.il/prdPics/56955_plbclip_pic.jpg
איסלנד - שלמה ארצי - https://app.karaokevideo.co.il/download/?id=8308 | תמונה: https://www.karaoke.co.il/prdPics/8308_102907_plbclip_pic.jpg
השיר שאת אוהבת - עידן יניב - https://app.karaokevideo.co.il/download/?id=60951A | תמונה: https://www.karaoke.co.il/prdPics/60951A_601993_plbclip_pic.jpg
או לה פופה - נועה קירל - https://app.karaokevideo.co.il/download/?id=62393A | תמונה: https://www.karaoke.co.il/prdPics/62393A_570961_plbclip_pic.jpg
התחלה חדשה - בנזין - https://app.karaokevideo.co.il/download/?id=55952 | תמונה: https://www.karaoke.co.il/prdPics/55952_plbclip_pic.jpg
אליס - אודיה - https://app.karaokevideo.co.il/download/?id=62043A | תמונה: https://www.karaoke.co.il/prdPics/62043A_166005_plbclip_pic.jpg
מלי מלי - ששון איפרם שאולוב - https://app.karaokevideo.co.il/download/?id=62197A | תמונה: https://www.karaoke.co.il/prdPics/62197A_121028_plbclip_pic.jpg
אני מאמין - אמני ישראל - https://app.karaokevideo.co.il/download/?id=60930A | תמונה: https://www.karaoke.co.il/prdPics/60930A_124173_plbclip_pic.jpg
הסוף הזה - עומר אדם - https://app.karaokevideo.co.il/download/?id=62213A | תמונה: https://www.karaoke.co.il/prdPics/62213A_139623_plbclip_pic.jpg
החדר מסתובב - אייל גולן - https://app.karaokevideo.co.il/download/?id=62300A | תמונה: https://www.karaoke.co.il/prdPics/62300A_212650_plbclip_pic.jpg
סלסולים - סטטיק ובן אל תבורי - https://app.karaokevideo.co.il/download/?id=58461 | תמונה: https://www.karaoke.co.il/prdPics/58461_plbclip_pic.jpg
עד שהגעת אליי - אליה והב - https://app.karaokevideo.co.il/download/?id=62164A | תמונה: https://www.karaoke.co.il/prdPics/62164A_212115_plbclip_pic.jpg
ארץ טרופית יפה - יהודית רביץ - https://app.karaokevideo.co.il/download/?id=2207 | תמונה: https://www.karaoke.co.il/prdPics/2207_296247_plbclip_pic.jpg
תשמור על העולם - דוד דאור - https://app.karaokevideo.co.il/download/?id=59166 | תמונה: https://www.karaoke.co.il/prdPics/59166_627321_plbclip_pic.jpg
חיים שלי - עדן בן זקן - https://app.karaokevideo.co.il/download/?id=59350 | תמונה: https://www.karaoke.co.il/prdPics/59350_211695_plbclip_pic.jpg
אצל הדודה והדוד 2017 - נועה קירל ואגם בוחבוט - https://app.karaokevideo.co.il/download/?id=59191 | תמונה: https://www.karaoke.co.il/prdPics/59191_106077_plbclip_pic.jpg
תן - רוני דלומי - https://app.karaokevideo.co.il/download/?id=55567 | תמונה: https://www.karaoke.co.il/prdPics/55567_plbclip_pic.jpg
נותן את הלב - עידן יניב - https://app.karaokevideo.co.il/download/?id=9303 | תמונה: https://www.karaoke.co.il/prdPics/9303_plbclip_pic.gif
אתה הולך איתי - עקיבא - https://app.karaokevideo.co.il/download/?id=61225A | תמונה: https://www.karaoke.co.il/prdPics/61225A_205929_plbclip_pic.jpg
10 - איתי לוי - https://app.karaokevideo.co.il/download/?id=62250A | תמונה: https://www.karaoke.co.il/prdPics/62250A_187325_plbclip_pic.jpg
שער הרחמים - מאיר בנאי - https://app.karaokevideo.co.il/download/?id=55531 | תמונה: https://www.karaoke.co.il/prdPics/55531_plbclip_pic.jpg
תיק קטן - נס וסטילה - https://app.karaokevideo.co.il/download/?id=61416A | תמונה: https://www.karaoke.co.il/prdPics/61416A_657919_plbclip_pic.jpg
ישנן בנות - דנה אינטרנשיונל - https://app.karaokevideo.co.il/download/?id=8008 | תמונה: https://www.karaoke.co.il/prdPics/8008_102264_plbclip_pic.jpg
גלשן - דני סנדרסון - https://app.karaokevideo.co.il/download/?id=4202 | תמונה: https://www.karaoke.co.il/prdPics/4202_plbclip_pic.jpg
שיר אהבה אינדיאני - עלמה זוהר - https://app.karaokevideo.co.il/download/?id=9207 | תמונה: https://www.karaoke.co.il/prdPics/9207_183677_plbclip_pic.jpg
הפיל הכחול - ליאל נחתום - https://app.karaokevideo.co.il/download/?id=62332A | תמונה: https://www.karaoke.co.il/prdPics/62332A_454555_plbclip_pic.jpg
הכל טוב - אייל גולן - https://app.karaokevideo.co.il/download/?id=62228A | תמונה: https://www.karaoke.co.il/prdPics/62228A_170300_plbclip_pic.jpg
רוב השעות - הפרויקט של עידן רייכל - https://app.karaokevideo.co.il/download/?id=56445 | תמונה: https://www.karaoke.co.il/prdPics/56445_plbclip_pic.jpg
Sing פסטיגל - סינג פסטיגל - 2023 - https://app.karaokevideo.co.il/download/?id=61500A | תמונה: https://www.karaoke.co.il/prdPics/61500A_207021_plbclip_pic.jpg
את באה ונוגעת - אורי זר - https://app.karaokevideo.co.il/download/?id=62315A | תמונה: https://www.karaoke.co.il/prdPics/62315A_206589_plbclip_pic.jpg
שיר הרעות - להקת הנחל - https://app.karaokevideo.co.il/download/?id=7511 | תמונה: https://www.karaoke.co.il/prdPics/7511_plbclip_pic.jpg
עבדו - שילה אליה - https://app.karaokevideo.co.il/download/?id=62339A | תמונה: https://www.karaoke.co.il/prdPics/62339A_198180_plbclip_pic.jpg
אל תשטה באהבה - יהורם גאון - https://app.karaokevideo.co.il/download/?id=56278 | תמונה: https://www.karaoke.co.il/prdPics/56278_plbclip_pic.jpg
בין הטוב והרע - אייל גולן - https://app.karaokevideo.co.il/download/?id=56413 | תמונה: https://www.karaoke.co.il/prdPics/56413_plbclip_pic.jpg
נגד הרוח - שלום חנוך - https://app.karaokevideo.co.il/download/?id=56344 | תמונה: https://www.karaoke.co.il/prdPics/56344_plbclip_pic.jpg
בוקר טוב אהבה שלי - אודיה - https://app.karaokevideo.co.il/download/?id=62294A | תמונה: https://www.karaoke.co.il/prdPics/62294A_158175_plbclip_pic.jpg
חלום של כל גבר - סאבלימינל מארח את גלעד ויטל - https://app.karaokevideo.co.il/download/?id=57780 | תמונה: https://www.karaoke.co.il/prdPics/57780_plbclip_pic.jpg
יש לי סיכוי - אביתר בנאי - https://www.youtube.com/watch?v=A87C22Yz2N4 | תמונה: https://i.ytimg.com/vi/A87C22Yz2N4/maxresdefault.jpg
הלב שלי - ישי ריבו - https://app.karaokevideo.co.il/download/?id=59704 | תמונה: https://www.karaoke.co.il/images/song_border_orig.png
מסיבה בחיפה - האולטראס, איתי לוי ו DJ אילון מתנה - https://app.karaokevideo.co.il/download/?id=58497 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/04/1c/ba/041cba30-354b-a0e0-2d80-48be337b7719/cover.jpg/600x600bb.jpg
תוכו רצוף אהבה - ישי ריבו - https://app.karaokevideo.co.il/download/?id=59485 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music1/v4/67/f8/33/67f8334e-26c6-465a-6e4d-04284a82df4e/889845407935.jpg/600x600bb.jpg
הנה ימים באים - ישי ריבו - https://app.karaokevideo.co.il/download/?id=59481 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/01/f6/9c/01f69cf5-6442-d92a-5cf6-c07aaf236bfa/191773577339.jpg/600x600bb.jpg
לשוב הביתה - ישי ריבו - https://app.karaokevideo.co.il/download/?id=59471 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/b9/6a/cc/b96acc57-7a96-e3c6-3d5a-c95401d5d041/191773975159.jpg/600x600bb.jpg
אחת ולתמיד - ישי ריבו - https://app.karaokevideo.co.il/download/?id=59472 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/ef/b4/8d/efb48dea-7058-9234-189c-9b6d6f005c5a/192562202166.jpg/600x600bb.jpg
השעות הקטנות - ניב דמירל - https://app.karaokevideo.co.il/download/?id=60853A | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/78/c9/bb/78c9bb5b-aa4c-3486-dbe2-479864db83ec/7294276308660.png/600x600bb.jpg
כאב של לוחמים - עידן עמדי - https://www.youtube.com/watch?v=ItWhA-SO038&list=PLG0LRZn4zZcqSg0ol_3YRqzmSmqLFWbR9&index=1 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/c7/4a/fb/c74afb10-8834-e9bf-c47b-bf8a97b74b7b/7294276306055.jpg/600x600bb.jpg
חלק מהזמן - עידן עמדי - https://app.karaokevideo.co.il/download/?id=58401 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/88/1a/f9/881af973-fa79-d5d4-7575-26049182e087/7294276308455.png/600x600bb.jpg
בזמן האחרון - עידן עמדי - https://app.karaokevideo.co.il/download/?id=57083 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/c4/99/4e/c4994ea4-0db8-4ea0-88d3-3d7666386d13/7294276306772.png/600x600bb.jpg
עטלף עיוור - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=61419A | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/16/2c/3e/162c3e3c-9897-9da8-259e-59e80e003451/26UM1IM45647.rgb.jpg/600x600bb.jpg
אלוף העולם - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=59729 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/f8/55/52/f85552e2-abde-18ab-7586-253144d5d006/26UM1IM41248.rgb.jpg/600x600bb.jpg
אמא אם הייתי - חנן בן ארי - https://app.karaokevideo.co.il/download/?id=58533 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/8c/77/39/8c7739dc-2cbc-3fde-2ede-94c7df3ca03a/26UM1IM46144.rgb.jpg/600x600bb.jpg
היא לא יודעת מה עובר עלי - שלמה ארצי - https://app.karaokevideo.co.il/download/?id=409 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/6d/24/eb/6d24ebd5-1977-fdfe-85f8-e181fbad21d9/dj.cglguruo.jpg/600x600bb.jpg
זה מה שנשאר - שלמה ארצי - https://app.karaokevideo.co.il/download/?id=15110 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/32/52/7e/32527e06-d585-26b9-7df8-1663e7e0b37d/7293372560026.png/600x600bb.jpg
לא עוזב את העיר - שלמה ארצי - https://app.karaokevideo.co.il/download/?id=15108 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/21/25/b5212516-266f-8d05-d20d-21d1bd92d945/7290116166339.png/600x600bb.jpg
לתת ולקחת - שלמה ארצי ודודו טסה - https://app.karaokevideo.co.il/download/?id=56418 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/6b/82/bb/6b82bb5e-ae7a-7b6b-56ca-be786e2873b6/7294276648247.png/600x600bb.jpg
מי לא יבוא - בניה ברבי ואברהם טל - https://app.karaokevideo.co.il/download/previewaudio?id=60804A | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a9/24/b1/a924b1f1-31fd-4d24-380e-3f9f749b2a36/7290115398731.png/600x600bb.jpg
מתוק כשמרלי - אליעד נחום - https://app.karaokevideo.co.il/download/previewaudio?id=57917 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/d1/67/20/d16720c6-2c8d-85e3-31b9-b3393a5ee3bb/7290115396010.png/600x600bb.jpg
לומדת ללכת - נסרין - https://app.karaokevideo.co.il/download/previewaudio?id=59041 | תמונה: https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/3c/f7/85/3cf78584-f489-7a1f-788f-b12f2904ae18/3614977940497.png/600x600bb.jpg
`

const TOP_LOVED_IDS = [
  '61832A', // 1. מה יהיה מחר - פאר טסי
  '62048A', // 2. עוף מוזר - פאר טסי
  '59471',  // 3. לשוב הביתה - ישי ריבו
  '61419A', // 4. עטלף עיוור - חנן בן ארי
  '62372A', // 5. ילדה מטורפת - בר צברי
  '61859A', // 6. תמיד אוהב אותי - ששון איפרם שאולוב
  '59594',  // 7. רגע - חנן בן ארי
  '62246A', // 8. 06 - איתי לוי
  '57083',  // 9. בזמן האחרון - עידן עמדי
  '61392A', // 10. עיר נמל - אייל גולן
] as const;

const TOP_LOVED_RANK_BY_ID = new Map<string, number>(
  TOP_LOVED_IDS.map((id, idx) => [id, TOP_LOVED_IDS.length - idx]),
);

const parsed = parseSongLines(RAW_SONGS_TEXT).songs;
const reordered =
  parsed.length > 18 ? [...parsed.slice(-18), ...parsed.slice(0, -18)] : parsed;

export const INITIAL_SONGS: Song[] = reordered.map((song) => ({
  ...song,
  imageUrl: HD_ARTWORK_BY_ID[song.id] ?? song.imageUrl,
  fallbackImageUrl: song.imageUrl,
  defaultRank: TOP_LOVED_RANK_BY_ID.get(song.id) ?? 0,
}));