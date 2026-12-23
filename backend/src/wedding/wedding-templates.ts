export type WeddingSideKey = 'GROOM' | 'BRIDE';

export type TemplateItem = {
  kind: 'SAMAGRI' | 'TASK' | 'STANDARD';
  titleEn: string;
  titleMr: string;
  quantity?: string;
};

export type ProgramTemplate = {
  key: string;
  sortOrder: number;
  nameEn: string;
  nameMr: string;
  hostEn: string;
  hostMr: string;
  sequenceEn: string[];
  sequenceMr: string[];
  optional?: boolean;
  items: Record<WeddingSideKey, TemplateItem[]>;
};

const both = (items: TemplateItem[]): Record<WeddingSideKey, TemplateItem[]> => ({
  GROOM: items,
  BRIDE: items,
});

export const WEDDING_PROGRAMS: ProgramTemplate[] = [
  {
    key: 'saakharpuda',
    sortOrder: 1,
    nameEn: 'Saakharpuda',
    nameMr: 'साखरपुडा',
    hostEn: 'Usually bride’s home or a small hall',
    hostMr: 'बहुधा वधूचे घर किंवा छोटे हॉल',
    sequenceEn: ['Fix muhurat', 'Welcome both families', 'Ganpati puja', 'Gift exchange', 'Rings if planned', 'Family meal'],
    sequenceMr: ['मुहूर्त ठरवा', 'दोन्ही कुटुंबांचे स्वागत', 'गणपती पूजा', 'आहेर देवाणघेवाण', 'अंगठ्या', 'जेवण'],
    items: {
      BRIDE: [
        { kind: 'SAMAGRI', titleEn: 'Paat, aasan, samai, bell, kalash', titleMr: 'पाट, आसन, समई, घंटी, कलश' },
        { kind: 'SAMAGRI', titleEn: 'Haldi, kumkum, akshata, flowers, mango leaves', titleMr: 'हळद, कुंकू, अक्षता, फुले, आंब्याची पाने' },
        { kind: 'SAMAGRI', titleEn: 'Coconut, rice, sugar, fruits for puja', titleMr: 'नारळ, तांदूळ, साखर, पूजेची फळे' },
        { kind: 'TASK', titleEn: 'Confirm host home or hall and guest count', titleMr: 'यजमान घर/हॉल आणि पाहुणे संख्या ठरवा' },
        { kind: 'TASK', titleEn: 'Prepare coconut, coin or clothes for the groom', titleMr: 'वरासाठी नारळ, नाणे किंवा कपडे तयार ठेवा' },
      ],
      GROOM: [
        { kind: 'SAMAGRI', titleEn: 'Oti items: dry fruits, fruits, rice, halkund', titleMr: 'ओटीचे सामान: सुकामेवा, फळे, तांदूळ, हळकुंड' },
        { kind: 'SAMAGRI', titleEn: 'Saree-choli, ring, pedha packet, betel leaves', titleMr: 'साडी-चोळी, अंगठी, पेढ्यांचा पुडा, विड्याची पाने' },
        { kind: 'TASK', titleEn: 'Confirm gifts for the bride and travel of varaadh', titleMr: 'वधूसाठी आहेर आणि वऱ्हाडाचा प्रवास ठरवा' },
        { kind: 'TASK', titleEn: 'Carry sugar packet and family elders list', titleMr: 'साखरेचा पुडा आणि वडीलधाऱ्यांची यादी घ्या' },
      ],
    },
  },
  {
    key: 'shishtachaar',
    sortOrder: 2,
    nameEn: 'Shishtachaar',
    nameMr: 'शिष्टाचार',
    hostEn: 'Family courtesy visit after engagement',
    hostMr: 'साखरपुड्यानंतर औपचारिक कौटुंबिक भेट',
    sequenceEn: ['Fix visit date', 'Elders meet', 'Aher / gifts', 'Discuss wedding dates'],
    sequenceMr: ['भेटीची तारीख', 'वडीलधाऱ्यांची भेट', 'आहेर', 'लग्नाच्या तारखा'],
    items: both([
      { kind: 'TASK', titleEn: 'Confirm elders attending from both homes', titleMr: 'दोन्ही घरातील वडीलधारी यादी' },
      { kind: 'TASK', titleEn: 'Prepare modest gifts and sweets', titleMr: 'साधे आहेर आणि मिठाई तयार ठेवा' },
      { kind: 'TASK', titleEn: 'Note family customs before the visit', titleMr: 'भेटीआधी घरच्या चाली नोंदवा' },
    ]),
  },
  {
    key: 'meeth-halad-dalne',
    sortOrder: 3,
    nameEn: 'Meeth Halad Dalne',
    nameMr: 'मीठ हळद दळणे',
    hostEn: 'Each home, with suvasinis',
    hostMr: 'प्रत्येक घरी, सुवासिनींसह',
    sequenceEn: ['Invite suvasinis', 'Set jata / ukhal', 'Grind turmeric and salt', 'Sing ovis', 'Store haldi for later'],
    sequenceMr: ['सुवासिनींना बोलवा', 'जाते/उखळ मांडा', 'हळद-मीठ दळा', 'ओव्या', 'हळद साठवा'],
    items: both([
      { kind: 'SAMAGRI', titleEn: 'Halkund and salt', titleMr: 'हळकुंड आणि मीठ', quantity: 'as needed' },
      { kind: 'SAMAGRI', titleEn: 'Jata or ukhal, mango leaves', titleMr: 'जाते किंवा उखळ, आंब्याची पाने' },
      { kind: 'TASK', titleEn: 'Invite five suvasinis', titleMr: 'पाच सुवासिनींना आमंत्रण' },
      { kind: 'TASK', titleEn: 'Keep the ground haldi safe for Haldi day', titleMr: 'हळदीच्या दिवसासाठी दळलेली हळद जपा' },
    ]),
  },
  {
    key: 'dev-deepavali',
    sortOrder: 4,
    nameEn: 'Dev Deepavali',
    nameMr: 'देव दिवाळी',
    hostEn: 'Each home, kuladevata puja',
    hostMr: 'प्रत्येक घरी कुलदैवत पूजा',
    sequenceEn: ['Clean the देवघर', 'Light lamps', 'Kuladevata puja', 'Naivedya'],
    sequenceMr: ['देवघर स्वच्छ', 'दिवे लावा', 'कुलदैवत पूजा', 'नैवेद्य'],
    items: both([
      { kind: 'SAMAGRI', titleEn: 'Oil lamps, wicks, incense, flowers', titleMr: 'समई, वाती, उदबत्ती, फुले' },
      { kind: 'SAMAGRI', titleEn: 'Naivedya items as per family custom', titleMr: 'घरच्या चालीनुसार नैवेद्य' },
      { kind: 'TASK', titleEn: 'Confirm deity names and family paddhati', titleMr: 'दैवत नावे आणि घरची पद्धत नक्की करा' },
    ]),
  },
  {
    key: 'mehendi',
    sortOrder: 5,
    nameEn: 'Mehendi',
    nameMr: 'मेहेंदी',
    hostEn: 'Usually bride’s side',
    hostMr: 'बहुधा वधूपक्ष',
    sequenceEn: ['Book artist', 'Seat guests', 'Apply mehendi', 'Songs and photos'],
    sequenceMr: ['कलाकार बुक', 'बैठक', 'मेहेंदी', 'गाणी आणि फोटो'],
    items: {
      BRIDE: [
        { kind: 'TASK', titleEn: 'Book mehendi artist and confirm design', titleMr: 'मेहेंदी कलाकार आणि डिझाइन ठरवा' },
        { kind: 'SAMAGRI', titleEn: 'Cones, seating, towels, aftercare oil', titleMr: 'कोन, बैठक, टॉवेल, तेल' },
        { kind: 'TASK', titleEn: 'Plan songs, snacks, and photographer', titleMr: 'गाणी, नाश्ता, फोटोग्राफर' },
      ],
      GROOM: [
        { kind: 'TASK', titleEn: 'Confirm attendance and gifts', titleMr: 'उपस्थिती आणि आहेर ठरवा' },
        { kind: 'TASK', titleEn: 'Arrange travel to the bride’s mehendi', titleMr: 'वधूच्या मेहेंदीसाठी प्रवास' },
      ],
    },
  },
  {
    key: 'seemant-pujan',
    sortOrder: 6,
    nameEn: 'Seemant Pujan',
    nameMr: 'सीमांत पूजन',
    hostEn: 'Bride’s family welcomes the groom',
    hostMr: 'वधूपक्ष वराचे स्वागत करतो',
    sequenceEn: ['Receive varaadh', 'Wash groom’s feet', 'Tilak and aarti', 'Gifts', 'Family meal'],
    sequenceMr: ['वऱ्हाड स्वागत', 'पाय धुणे', 'टिळा आणि आरती', 'आहेर', 'जेवण'],
    items: {
      BRIDE: [
        { kind: 'SAMAGRI', titleEn: 'Aarti thali, water, kumkum, rice', titleMr: 'आरती ताट, पाणी, कुंकू, तांदूळ' },
        { kind: 'TASK', titleEn: 'Prepare gifts for the groom and his parents', titleMr: 'वर आणि त्यांच्या पालकांसाठी आहेर' },
        { kind: 'TASK', titleEn: 'Plan welcome at hall or home entrance', titleMr: 'हॉल/घराच्या दारात स्वागत नियोजन' },
      ],
      GROOM: [
        { kind: 'TASK', titleEn: 'Confirm varaadh arrival time', titleMr: 'वऱ्हाड पोहोचण्याची वेळ' },
        { kind: 'TASK', titleEn: 'Prepare gifts for the bride', titleMr: 'वधूसाठी आहेर तयार ठेवा' },
      ],
    },
  },
  {
    key: 'sangeet',
    sortOrder: 7,
    nameEn: 'Sangeet',
    nameMr: 'संगीत',
    hostEn: 'Shared family program',
    hostMr: 'दोन्ही कुटुंबांचा कार्यक्रम',
    sequenceEn: ['Book venue and sound', 'Practice dances', 'Outfits', 'Host the evening'],
    sequenceMr: ['स्थळ आणि साऊंड', 'नृत्य सराव', 'पोशाख', 'संध्याकाळ'],
    items: both([
      { kind: 'TASK', titleEn: 'Book venue, sound, and host', titleMr: 'स्थळ, साऊंड आणि सूत्रसंचालक' },
      { kind: 'TASK', titleEn: 'Finalise dance list and outfits', titleMr: 'नृत्य यादी आणि पोशाख' },
      { kind: 'TASK', titleEn: 'Confirm photographer and dinner', titleMr: 'फोटोग्राफर आणि जेवण' },
    ]),
  },
  {
    key: 'haldi',
    sortOrder: 8,
    nameEn: 'Haldi',
    nameMr: 'हळद',
    hostEn: 'Each home; often groom first',
    hostMr: 'प्रत्येक घरी; अनेकदा आधी वर',
    sequenceEn: ['Prepare paste', 'Apply with mango leaves', 'Family blessings', 'Bath', 'Send ushti halad if custom'],
    sequenceMr: ['पेस्ट तयार', 'आंब्याच्या पानांनी लावा', 'आशीर्वाद', 'स्नान', 'उष्टी हळद'],
    items: {
      BRIDE: [
        { kind: 'SAMAGRI', titleEn: 'Haldi paste, mango leaves, haldi outfit', titleMr: 'हळद पेस्ट, आंब्याची पाने, हळदीचा पोशाख' },
        { kind: 'TASK', titleEn: 'Receive ushti halad if that is family custom', titleMr: 'घरची चाल असेल तर उष्टी हळद स्वीकारा' },
        { kind: 'TASK', titleEn: 'Keep indoor rest after haldi', titleMr: 'हळदीनंतर घरात विश्रांती' },
      ],
      GROOM: [
        { kind: 'SAMAGRI', titleEn: 'Haldi paste, mango leaves, haldi clothes', titleMr: 'हळद पेस्ट, आंब्याची पाने, हळदीचे कपडे' },
        { kind: 'TASK', titleEn: 'Apply haldi first if family follows that order', titleMr: 'घरची चाल असेल तर आधी वराला हळद' },
        { kind: 'TASK', titleEn: 'Send leftover haldi to the bride’s home', titleMr: 'उरलेली हळद वधूगृही पाठवा' },
      ],
    },
  },
  {
    key: 'wedding',
    sortOrder: 9,
    nameEn: 'Wedding',
    nameMr: 'लग्न',
    hostEn: 'Mandap day',
    hostMr: 'मंडप दिन',
    sequenceEn: ['Gaurihar / Ganpati', 'Antarpat and mangalashtak', 'Kanyadaan', 'Mangalsutra', 'Blessings'],
    sequenceMr: ['गौरीहर / गणपती', 'अंतरपाट आणि मंगलाष्टक', 'कन्यादान', 'मंगळसूत्र', 'आशीर्वाद'],
    items: {
      BRIDE: [
        { kind: 'SAMAGRI', titleEn: 'Antarpat, mangalsutra, mundavalya, akshata', titleMr: 'अंतरपाट, मंगळसूत्र, मुंडावळ्या, अक्षता' },
        { kind: 'TASK', titleEn: 'Confirm muhurat with guruji', titleMr: 'गुरुजींसोबत मुहूर्त नक्की करा' },
        { kind: 'TASK', titleEn: 'Bridal ready time and mandap entry', titleMr: 'वधू तयार वेळ आणि मंडप प्रवेश' },
      ],
      GROOM: [
        { kind: 'TASK', titleEn: 'Varaadh arrival and groom ready time', titleMr: 'वऱ्हाड आगमन आणि वर तयार वेळ' },
        { kind: 'SAMAGRI', titleEn: 'Groom attire, mundavalya, coconut', titleMr: 'वराचा पोशाख, मुंडावळ्या, नारळ' },
        { kind: 'TASK', titleEn: 'Confirm pandit and mandap seating', titleMr: 'पंडित आणि मंडप बैठक' },
      ],
    },
  },
  {
    key: 'saptapadi',
    sortOrder: 10,
    nameEn: 'Saptapadi',
    nameMr: 'सप्तपदी',
    hostEn: 'Wedding day, at the sacred fire',
    hostMr: 'लग्नदिनी अग्नीसमोर',
    sequenceEn: ['Seven rice heaps ready', 'Seven steps and vows', 'Confirm rite complete'],
    sequenceMr: ['साता तांदूळ राशी', 'सात पावले', 'विधी पूर्ण'],
    items: both([
      { kind: 'SAMAGRI', titleEn: 'Rice heaps, ghee, havan samagri', titleMr: 'तांदूळ राशी, तूप, हवन साहित्य' },
      { kind: 'TASK', titleEn: 'Ask guruji the exact saptapadi order', titleMr: 'गुरुजींकडून सप्तपदी क्रम विचारा' },
    ]),
  },
  {
    key: 'vidai',
    sortOrder: 11,
    nameEn: 'Vidai',
    nameMr: 'पाठवणी / विदाई',
    hostEn: 'Bride’s family farewell',
    hostMr: 'वधूपक्षाची पाठवणी',
    sequenceEn: ['Blessings from elders', 'Farewell', 'Leave for groom’s home'],
    sequenceMr: ['वडीलधाऱ्यांचे आशीर्वाद', 'निरोप', 'वराच्या घरी प्रस्थान'],
    items: {
      BRIDE: [
        { kind: 'TASK', titleEn: 'Plan farewell order and family photos', titleMr: 'निरोप क्रम आणि कौटुंबिक फोटो' },
        { kind: 'TASK', titleEn: 'Keep vahana and luggage ready', titleMr: 'वाहन आणि सामान तयार' },
      ],
      GROOM: [
        { kind: 'TASK', titleEn: 'Confirm departure time and route', titleMr: 'निघण्याची वेळ आणि मार्ग' },
      ],
    },
  },
  {
    key: 'bahu-swagat',
    sortOrder: 12,
    nameEn: 'Bahu Swagat',
    nameMr: 'सून स्वागत',
    hostEn: 'Groom’s home welcome',
    hostMr: 'वराच्या घरी स्वागत',
    sequenceEn: ['Aarti at the door', 'Rice kalash', 'Right-foot entry', 'Home mandir'],
    sequenceMr: ['दारात आरती', 'तांदळाचा कलश', 'उजवा पाय', 'घरचे देऊळ'],
    items: {
      GROOM: [
        { kind: 'SAMAGRI', titleEn: 'Aarti thali, rice kalash, rangoli', titleMr: 'आरती ताट, तांदूळ कलश, रांगोळी' },
        { kind: 'TASK', titleEn: 'Prepare welcome by mother-in-law and elders', titleMr: 'सासू आणि वडीलधाऱ्यांचे स्वागत' },
      ],
      BRIDE: [
        { kind: 'TASK', titleEn: 'Know the grihapravesh steps for this home', titleMr: 'या घरच्या गृहप्रवेश पायऱ्या जाणून घ्या' },
      ],
    },
  },
  {
    key: 'satya-narayan',
    sortOrder: 13,
    nameEn: 'Satya Narayan',
    nameMr: 'सत्यनारायण',
    hostEn: 'Often the next day after wedding',
    hostMr: 'बहुधा लग्नानंतर दुसऱ्या दिवशी',
    sequenceEn: ['Invite priest', 'Katha', 'Prasad', 'Guest meal'],
    sequenceMr: ['गुरुजी', 'कथा', 'प्रसाद', 'जेवण'],
    items: both([
      { kind: 'TASK', titleEn: 'Book priest and confirm katha time', titleMr: 'गुरुजी आणि कथेची वेळ' },
      { kind: 'SAMAGRI', titleEn: 'Puja samagri and prasad', titleMr: 'पूजा साहित्य आणि प्रसाद' },
    ]),
  },
  {
    key: 'kul-devi-darshan',
    sortOrder: 14,
    nameEn: 'Kul Devi Darshan',
    nameMr: 'कुलदेवी दर्शन',
    hostEn: 'Couple visits the family deity',
    hostMr: 'जोडपे कुलदैवत दर्शनाला जाते',
    sequenceEn: ['Fix travel', 'Offerings', 'Darshan', 'Return blessings'],
    sequenceMr: ['प्रवास', 'अर्पण', 'दर्शन', 'आशीर्वाद'],
    items: both([
      { kind: 'TASK', titleEn: 'Confirm temple, date, and who accompanies', titleMr: 'मंदिर, तारीख आणि सोबत कोण' },
      { kind: 'SAMAGRI', titleEn: 'Offerings as per family custom', titleMr: 'घरच्या चालीनुसार अर्पण' },
    ]),
  },
  {
    key: 'rutu-shaanti',
    sortOrder: 15,
    nameEn: 'Rutu Shaanti',
    nameMr: 'ऋतुशांती',
    hostEn: 'Optional private family sanskar',
    hostMr: 'ऐच्छिक खाजगी कौटुंबिक संस्कार',
    optional: true,
    sequenceEn: ['Decide with elders if the family observes it', 'Keep details private'],
    sequenceMr: ['घरच्यांसोबत ठरवा', 'तपशील खाजगी ठेवा'],
    items: {
      BRIDE: [
        { kind: 'TASK', titleEn: 'Discuss privately with family elders if observed', titleMr: 'पाळत असाल तर घरातील ज्येष्ठांशी खाजगीत बोला' },
      ],
      GROOM: [
        { kind: 'TASK', titleEn: 'Support only if the family chooses to observe', titleMr: 'कुटुंब ठरवेल तरच साथ द्या' },
      ],
    },
  },
];

export const STANDARD_PREP: TemplateItem[] = [
  { kind: 'STANDARD', titleEn: 'Set wedding budget and who pays', titleMr: 'लग्नाचा खर्च आणि कोण देणार ते ठरवा' },
  { kind: 'STANDARD', titleEn: 'Start guest list', titleMr: 'पाहुण्यांची यादी सुरू करा' },
  { kind: 'STANDARD', titleEn: 'Shortlist and book venue', titleMr: 'हॉल/स्थळ शॉर्टलिस्ट आणि बुक करा' },
  { kind: 'STANDARD', titleEn: 'Book photographer', titleMr: 'फोटोग्राफर बुक करा' },
  { kind: 'STANDARD', titleEn: 'Plan outfits and jewellery', titleMr: 'पोशाख आणि दागिने' },
  { kind: 'STANDARD', titleEn: 'Order invitations', titleMr: 'पत्रिका ऑर्डर करा' },
  { kind: 'STANDARD', titleEn: 'Book makeup, mehendi, decor, catering, pandit', titleMr: 'मेकअप, मेहेंदी, डेकोर, केटरिंग, पंडित' },
  { kind: 'STANDARD', titleEn: 'Plan transport and wedding-day kit', titleMr: 'वाहतूक आणि लग्नदिवसाची किट' },
  { kind: 'STANDARD', titleEn: 'Reconfirm all vendors two days before', titleMr: 'दोन दिवस आधी सर्व व्हेंडर नक्की करा' },
];

export const VENDOR_CATEGORIES = [
  { key: 'venues', en: 'Venues', mr: 'स्थळे' },
  { key: 'photographers', en: 'Photographers', mr: 'फोटोग्राफर' },
  { key: 'makeup', en: 'Makeup', mr: 'मेकअप' },
  { key: 'mehendi', en: 'Mehendi', mr: 'मेहेंदी' },
  { key: 'decor', en: 'Decor / planners', mr: 'डेकोर / प्लॅनर' },
  { key: 'catering', en: 'Catering', mr: 'केटरिंग' },
  { key: 'invitations', en: 'Invitations', mr: 'पत्रिका' },
  { key: 'pandit', en: 'Pandit', mr: 'पंडित' },
  { key: 'jewellery', en: 'Jewellery', mr: 'दागिने' },
  { key: 'bridal_wear', en: 'Bridal wear', mr: 'वधू पोशाख' },
  { key: 'groom_wear', en: 'Groom wear', mr: 'वर पोशाख' },
];
