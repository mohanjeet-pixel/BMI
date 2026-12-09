// Ported verbatim from the n8n "RTO Market Intelligence Dashboard" workflow (node: ASP Layer). Do not edit the parsing logic here;
// change the source sheet instead. The small shim at the top gives the code the same inputs it had in n8n.
/* eslint-disable */
// ---- ASP parsing + district matching (shared by n8n node and local test) ----
export function aspBuild(track, southVals, GEO) {
  const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  const nm = s => ' ' + String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  const G = {}; // state -> [district]
  GEO.split('|').forEach(p => { const i = p.indexOf(':'); G[p.slice(0, i)] = p.slice(i + 1).split(';'); });
  const STATES = Object.keys(G);
  const SA = { 'tn': 'Tamil Nadu', 'ap': 'Andhra Pradesh', 'tg': 'Telangana', 'ts': 'Telangana', 'kl': 'Kerala', 'ka': 'Karnataka', 'py': 'Puducherry', 'jammu and kashmir': 'Jammu and Kashmir', 'andaman and nicobar': 'Andaman and Nicobar Islands', 'dadra nagar haveli': 'Dadra and Nagar Haveli and Daman and Diu' };
  const stOf = s => { const k = nm(s).trim(); if (SA[k]) return SA[k]; return STATES.find(x => nm(x).trim() === k) || ''; };
  // town / old-name -> [state, map district]
  const AL = {
    'thoothukudi': ['Tamil Nadu', 'Thoothukkudi'], 'myladuthurai': ['Tamil Nadu', 'Nagapattinam'], 'mayiladuthurai': ['Tamil Nadu', 'Nagapattinam'], 'nagapatinam': ['Tamil Nadu', 'Nagapattinam'],
    'sivakasi': ['Tamil Nadu', 'Virudhunagar'], 'virudhungar': ['Tamil Nadu', 'Virudhunagar'], 'marthandam': ['Tamil Nadu', 'Kanyakumari'], 'kalayarkoil': ['Tamil Nadu', 'Sivaganga'],
    'thisayanvilai': ['Tamil Nadu', 'Tirunelveli'], 'panagudi': ['Tamil Nadu', 'Tirunelveli'], 'palayamkottai': ['Tamil Nadu', 'Tirunelveli'], 'sankarnagar': ['Tamil Nadu', 'Tirunelveli'],
    'kanchipuram': ['Tamil Nadu', 'Kancheepuram'], 'pudhukottai': ['Tamil Nadu', 'Pudukkottai'], 'pudukottai': ['Tamil Nadu', 'Pudukkottai'], 'trichy': ['Tamil Nadu', 'Tiruchirappalli'],
    'pondicherry': ['Puducherry', 'Puducherry'], 'cn palayam': ['Tamil Nadu', 'Cuddalore'], 'vridhachalam': ['Tamil Nadu', 'Cuddalore'], 'virudhachalam': ['Tamil Nadu', 'Cuddalore'],
    'panruti': ['Tamil Nadu', 'Cuddalore'], 'chidhambaram': ['Tamil Nadu', 'Cuddalore'], 'chidambaram': ['Tamil Nadu', 'Cuddalore'], 'vazhapadi': ['Tamil Nadu', 'Salem'],
    'villuppuram': ['Tamil Nadu', 'Viluppuram'], 'villupuram': ['Tamil Nadu', 'Viluppuram'], 'alangulam': ['Tamil Nadu', 'Tenkasi'], 'paramakudi': ['Tamil Nadu', 'Ramanathapuram'],
    'palnadu': ['Andhra Pradesh', 'Guntur'], 'ntr': ['Andhra Pradesh', 'Krishna'], 'eluru': ['Andhra Pradesh', 'West Godavari'], 'bapatla': ['Andhra Pradesh', 'Guntur'],
    'narsipatnam': ['Andhra Pradesh', 'Visakhapatnam'], 'anakapalle': ['Andhra Pradesh', 'Visakhapatnam'], 'anakapalli': ['Andhra Pradesh', 'Visakhapatnam'],
    'kagaznagar': ['Telangana', 'Komaram Bheem'], 'asifabad': ['Telangana', 'Komaram Bheem'],
    'vanaparthy': ['Telangana', 'Wanaparthy'], 'rangareddy': ['Telangana', 'Ranga Reddy'], 'mahboobnagar': ['Telangana', 'Mahabubnagar'], 'medchel malkajgiri': ['Telangana', 'Medchal Malkajgiri'], 'jaisankar bhupalapally': ['Telangana', 'Jayashankar Bhupalapally'],
    'chindwara': ['Madhya Pradesh', 'Chhindwara'], 'sheore': ['Madhya Pradesh', 'Sehore'], 'alirajpr': ['Madhya Pradesh', 'Alirajpur'], 'barwah': ['Madhya Pradesh', 'Khargone'],
    'dhamnod': ['Madhya Pradesh', 'Dhar'], 'badnawar': ['Madhya Pradesh', 'Dhar'], 'depalpur': ['Madhya Pradesh', 'Indore'],
    'iglas': ['Uttar Pradesh', 'Aligarh'], 'gangiri': ['Uttar Pradesh', 'Aligarh'], 'anoopshar': ['Uttar Pradesh', 'Bulandshahr'], 'musafirkhana': ['Uttar Pradesh', 'Amethi'], 'rea bareli': ['Uttar Pradesh', 'Rae Bareli'], 'bhagpat': ['Uttar Pradesh', 'Baghpat'],
    'kichha': ['Uttarakhand', 'Udham Singh Nagar'], 'rudrapur': ['Uttarakhand', 'Udham Singh Nagar'], 'bajpur': ['Uttarakhand', 'Udham Singh Nagar'], 'kashipur': ['Uttarakhand', 'Udham Singh Nagar'], 'haldwani': ['Uttarakhand', 'Nainital'], 'srinagar': ['Uttarakhand', 'Pauri Garhwal'],
    'north 24 pgs': ['West Bengal', 'North 24 Parganas'], 'south 24 pgs': ['West Bengal', 'South 24 Parganas'], 'east midnapore': ['West Bengal', 'Purba Medinipur'], 'paschim burdwan': ['West Bengal', 'Paschim Bardhaman'],
    'dharashiv': ['Maharashtra', 'Osmanabad'], 'ahilyanagar': ['Maharashtra', 'Ahmednagar'], 'amaravati': ['Maharashtra', 'Amravati'],
    'bolangir': ['Odisha', 'Balangir'], 'beawar': ['Rajasthan', 'Ajmer'], 'sas nagar': ['Punjab', 'S.A.S. Nagar'], 'sbs nagar': ['Punjab', 'Shahid Bhagat Singh Nagar'], 'darbanga': ['Bihar', 'Darbhanga']
  };
  const matchDist = (text, st) => {
    const a = nm(text); const cands = [];
    const add = (s, d, k) => { const i = a.lastIndexOf(nm(k)); if (i >= 0) cands.push({ s, d, end: i + nm(k).length, len: k.length }); };
    (st && G[st] ? [st] : []).forEach(s => G[s].forEach(d => add(s, d, d)));
    Object.keys(AL).forEach(k => { if (!st || AL[k][0] === st || AL[k][0] === 'Puducherry' || (st === 'Andhra Pradesh' && AL[k][0] === 'Telangana') || (st === 'Madhya Pradesh' && AL[k][0] === 'Uttar Pradesh')) add(AL[k][0], AL[k][1], k); });
    if (!cands.length) { // other state, unique district name only
      const hits = []; STATES.forEach(s => G[s].forEach(d => { if (a.indexOf(nm(d)) >= 0) hits.push({ s, d }); }));
      if (hits.length === 1) return { s: hits[0].s, d: hits[0].d, moved: hits[0].s !== st };
      return null;
    }
    cands.sort((x, y) => y.end - x.end || y.len - x.len);
    return { s: cands[0].s, d: cands[0].d, moved: !!st && cands[0].s !== st };
  };
  const stat = v => { const t = clean(v).toLowerCase(); return t.startsWith('activ') ? 'Active' : t.startsWith('new') ? 'New' : t.startsWith('inact') ? 'Inactive' : t.startsWith('remov') ? 'Removed' : t.indexOf('review') >= 0 ? 'Under Review' : 'Not set'; };
  const out = [], bad = [];
  // 1) monthly tracking: every state tab (not README / SUMMARY / All data)
  (track.sheets || []).forEach(sh => {
    const title = clean(sh.properties && sh.properties.title);
    if (/^(readme|summary)$/i.test(title) || /^all data/i.test(title)) return;
    const rows = ((sh.data && sh.data[0] && sh.data[0].rowData) || []).map(r => (r.values || []).map(c => clean(c && c.formattedValue)));
    const hi = rows.findIndex(r => r.some(x => /^district$/i.test(x)));
    if (hi < 0) return;
    const H = rows[hi].map(x => x.toLowerCase());
    const c = k => H.findIndex(h => h.indexOf(k) >= 0);
    const cS = H.findIndex(h => h === 'state'), cD = c('district'), cDl = c('dealership'), cShop = c('mechanic shop'), cN = c('asp contact name'), cSt = c('monthly status'), cIn = c('inception');
    rows.slice(hi + 1).forEach(r => {
      const dist = r[cD], shop = r[cShop], name = r[cN];
      if (!dist || !(shop || name)) return;
      const st = stOf(r[cS] || title);
      const m = matchDist(dist, st);
      const rec = { src: 'Monthly tracking', st: m ? m.s : st, d: m ? m.d : '', raw: dist, dealer: r[cDl], shop: shop || name, who: shop ? name : '', status: stat(r[cSt]), cat: 'ASP', since: r[cIn] || '' };
      if (m && m.moved) rec.note = 'state in sheet: ' + (r[cS] || title);
      (m ? out : bad).push(rec);
    });
  });
  // 2) ASP DATA - SOUTH (no status column: counted as Active)
  const V = (southVals && southVals.values) || [];
  const hi = V.findIndex(r => (r || []).some(x => /^district$/i.test(clean(x))));
  if (hi >= 0) {
    const H = V[hi].map(x => clean(x).toLowerCase());
    const c = k => H.findIndex(h => h.indexOf(k) >= 0);
    const cS = H.findIndex(h => h === 'state'), cD = c('district'), cDl = c('dealer'), cCo = c('company'), cCn = c('code name'), cCat = c('category'), cAp = c('appoint');
    V.slice(hi + 1).forEach(r0 => {
      const r = (r0 || []).map(clean);
      const dist = r[cD], co = r[cCo], cn = r[cCn];
      if (!dist || !(co || cn)) return;
      const st = stOf(r[cS]);
      const m = matchDist(dist, st);
      const isBA = /^ba$/i.test(r[cCat]) || /bull associate/i.test(co + ' ' + cn);
      const shop = co && !/^(bull associate|asp|mediator)$/i.test(co) ? co : cn;
      const rec = { src: 'ASP DATA South', st: m ? m.s : st, d: m ? m.d : '', raw: dist, dealer: r[cDl], shop, who: shop === co ? cn : '', status: 'Active', cat: isBA ? 'BA' : 'ASP', since: r[cAp] || '' };
      if (m && m.moved) rec.note = 'state in sheet: ' + r[cS];
      (m ? out : bad).push(rec);
    });
  }
  return { rows: out, unmatched: bad };
}

// ASP layer (01-Dec-2026): reads 'BULL_ASP_Monthly_Tracking_Google_Sheets_Format_v2' (every state tab) and
// 'ASP DATA -SOUTH as on 30th nov 2026' (Sheet1). Each ASP is matched to a map district on this server step
// (district column + town aliases; state taken from the sheet, corrected only when the town is clearly in another
// state). Turns the 'ASP (data awaited)' button into 'ASP' on the Traditional maps and the dealer popup map: an
// orange badge per district (or per state on the state map) with the number of working ASPs/BAs
// (all statuses except Inactive / Removed). Hover lists shop, dealer, status. Phone numbers are not shown.
const GEO_ASP = "Andaman and Nicobar Islands:Nicobars;North and Middle Andaman;South Andaman|Andhra Pradesh:Anantapur;Chittoor;East Godavari;Guntur;Krishna;Kurnool;Prakasam;S.P.S. Nellore;Srikakulam;Visakhapatnam;Vizianagaram;West Godavari;Y.S.R. Kadapa|Arunachal Pradesh:Anjaw;Changlang;East Kameng;East Siang;Kamle;Kra Daadi;Kurung Kumey;Lepa Rada;Lohit;Longding;Lower Dibang Valley;Lower Siang;Lower Subansiri;Namsai;Pakke Kessang;Papum Pare;Shi Yomi;Siang;Tawang;Tirap;Upper Dibang Valley;Upper Siang;Upper Subansiri;West Kameng;West Siang|Assam:Baksa;Barpeta;Biswanath;Bongaigaon;Cachar;Charaideo;Chirang;Darrang;Dhemaji;Dhubri;Dibrugarh;Dima Hasao;Goalpara;Golaghat;Hailakandi;Hojai;Jorhat;Kamrup;Kamrup Metropolitan;Karbi Anglong;Karimganj;Kokrajhar;Lakhimpur;Majuli;Morigaon;Nagaon;Nalbari;Sivasagar;Sonitpur;South Salmara Mankachar;Tinsukia;Udalguri;West Karbi Anglong|Bihar:Araria;Arwal;Aurangabad;Banka;Begusarai;Bhagalpur;Bhojpur;Buxar;Darbhanga;East Champaran;Gaya;Gopalganj;Jamui;Jehanabad;Kaimur;Katihar;Khagaria;Kishanganj;Lakhisarai;Madhepura;Madhubani;Munger;Muzaffarpur;Nalanda;Nawada;Patna;Purnia;Rohtas;Saharsa;Samastipur;Saran;Sheikhpura;Sheohar;Sitamarhi;Siwan;Supaul;Vaishali;West Champaran|Chandigarh:Chandigarh|Chhattisgarh:Balod;Baloda Bazar;Balrampur;Bametara;Bastar;Bijapur;Bilaspur;Dakshin Bastar Dantewada;Dhamtari;Durg;Gariaband;Janjgir Champa;Jashpur;Kabeerdham;Kondagaon;Korba;Koriya;Mahasamund;Mungeli;Narayanpur;Raigarh;Raipur;Rajnandgaon;Sukma;Surajpur;Surguja;Uttar Bastar Kanker|Dadra and Nagar Haveli and Daman and Diu:Dadra and Nagar Haveli;Daman;Diu|Delhi:Delhi|Goa:North Goa;South Goa|Gujarat:Ahmedabad;Amreli;Anand;Aravalli;Banaskantha;Bharuch;Bhavnagar;Botad;Chhota Udaipur;Dahod;Dang;Devbhumi Dwarka;Gandhinagar;Gir Somnath;Jamnagar;Junagadh;Kheda;Kutch;Mahisagar;Mehsana;Morbi;Narmada;Navsari;Panchmahal;Patan;Porbandar;Rajkot;Sabarkantha;Surat;Surendranagar;Tapi;Vadodara;Valsad;Vav-Tharad|Haryana:Ambala;Bhiwani;Charkhi Dadri;Faridabad;Fatehabad;Gurugram;Hisar;Jhajjar;Jind;Kaithal;Karnal;Kurukshetra;Mahendragarh;Nuh;Palwal;Panchkula;Panipat;Rewari;Rohtak;Sirsa;Sonipat;Yamunanagar|Himachal Pradesh:Bilaspur;Chamba;Hamirpur;Kangra;Kinnaur;Kullu;Lahaul and Spiti;Mandi;Shimla;Sirmaur;Solan;Una|Jammu and Kashmir:Anantnag;Bandipora;Baramulla;Budgam;Doda;Ganderbal;Jammu;Kathua;Kishtwar;Kulgam;Kupwara;Mirpur;Muzaffarabad;Pulwama;Punch;Rajouri;Ramban;Reasi;Samba;Shopiyan;Srinagar;Udhampur|Jharkhand:Bokaro;Chatra;Deoghar;Dhanbad;Dumka;East Singhbhum;Garhwa;Giridih;Godda;Gumla;Hazaribagh;Jamtara;Khunti;Koderma;Latehar;Lohardaga;Pakur;Palamu;Ramgarh;Ranchi;Sahibganj;Saraikela-Kharsawan;Simdega;West Singhbhum|Karnataka:Bagalkote;Ballari;Belagavi;Bengaluru Rural;Bengaluru Urban;Bidar;Chamarajanagara;Chikkaballapura;Chikkamagaluru;Chitradurga;Dakshina Kannada;Davanagere;Dharwad;Gadag;Hassan;Haveri;Kalaburagi;Kodagu;Kolar;Koppal;Mandya;Mysuru;Raichur;Ramanagara;Shivamogga;Tumakuru;Udupi;Uttara Kannada;Vijayapura;Yadgir|Kerala:Alappuzha;Ernakulam;Idukki;Kannur;Kasaragod;Kollam;Kottayam;Kozhikode;Malappuram;Palakkad;Pathanamthitta;Thiruvananthapuram;Thrissur;Wayanad|Ladakh:Kargil;Leh|Lakshadweep:Lakshadweep|Madhya Pradesh:Agar Malwa;Alirajpur;Anuppur;Ashoknagar;Balaghat;Barwani;Betul;Bhind;Bhopal;Burhanpur;Chhatarpur;Chhindwara;Damoh;Datia;Dewas;Dhar;Dindori;Guna;Gwalior;Harda;Hoshangabad;Indore;Jabalpur;Jhabua;Katni;Khandwa;Khargone;Mandla;Mandsaur;Morena;Narsinghpur;Neemuch;Niwari;Panna;Raisen;Rajgarh;Ratlam;Rewa;Sagar;Satna;Sehore;Seoni;Shahdol;Shajapur;Sheopur;Shivpuri;Sidhi;Singrauli;Tikamgarh;Ujjain;Umaria;Vidisha|Maharashtra:Ahmednagar;Akola;Amravati;Aurangabad;Beed;Bhandara;Buldhana;Chandrapur;Dhule;Gadchiroli;Gondia;Hingoli;Jalgaon;Jalna;Kolhapur;Latur;Mumbai;Nagpur;Nanded;Nandurbar;Nashik;Osmanabad;Palghar;Parbhani;Pune;Raigad;Ratnagiri;Sangli;Satara;Sindhudurg;Solapur;Thane;Wardha;Washim;Yavatmal|Manipur:Bishnupur;Chandel;Churachandpur;Imphal East;Imphal West;Jiribam;Kakching;Kamjong;Kangpokpi;Noney;Pherzawl;Senapati;Tamenglong;Tengnoupal;Thoubal;Ukhrul|Meghalaya:East Garo Hills;East Jaintia Hills;East Khasi Hills;North Garo Hills;Ribhoi;South Garo Hills;South West Garo Hills;South West Khasi Hills;West Garo Hills;West Jaintia Hills;West Khasi Hills|Mizoram:Aizawl;Champhai;Hnahthial;Khawzawl;Kolasib;Lawngtlai;Lunglei;Mamit;Saiha;Serchhip|Nagaland:Dimapur;Kiphire;Kohima;Longleng;Mokokchung;Mon;Peren;Phek;Tuensang;Wokha;Zunheboto|Odisha:Angul;Balangir;Balasore;Bargarh;Bhadrak;Boudh;Cuttack;Deogarh;Dhenkanal;Gajapati;Ganjam;Jagatsinghpur;Jajpur;Jharsuguda;Kalahandi;Kandhamal;Kendrapara;Kendujhar;Khordha;Koraput;Malkangiri;Mayurbhanj;Nabarangapur;Nayagarh;Nuapada;Puri;Rayagada;Sambalpur;Subarnapur;Sundargarh|Puducherry:Karaikal;Mahe;Puducherry;Yanam|Punjab:Amritsar;Barnala;Bathinda;Faridkot;Fatehgarh Sahib;Fazilka;Ferozepur;Gurdaspur;Hoshiarpur;Jalandhar;Kapurthala;Ludhiana;Mansa;Moga;Pathankot;Patiala;Rupnagar;S.A.S. Nagar;Sangrur;Shahid Bhagat Singh Nagar;Sri Muktsar Sahib;Tarn Taran|Rajasthan:Ajmer;Alwar;Banswara;Baran;Barmer;Bharatpur;Bhilwara;Bikaner;Bundi;Chittorgarh;Churu;Dausa;Dholpur;Dungarpur;Ganganagar;Hanumangarh;Jaipur;Jaisalmer;Jalore;Jhalawar;Jhunjhunu;Jodhpur;Karauli;Kota;Nagaur;Pali;Pratapgarh;Rajsamand;Sawai Madhopur;Sikar;Sirohi;Tonk;Udaipur|Sikkim:East Sikkim;North Sikkim;South Sikkim;West Sikkim|Tamil Nadu:Ariyalur;Chengalpattu;Chennai;Coimbatore;Cuddalore;Dharmapuri;Dindigul;Erode;Kallakurichi;Kancheepuram;Kanyakumari;Karur;Krishnagiri;Madurai;Nagapattinam;Namakkal;Nilgiris;Perambalur;Pudukkottai;Ramanathapuram;Ranipet;Salem;Sivaganga;Tenkasi;Thanjavur;Theni;Thiruvallur;Thiruvarur;Thoothukkudi;Tiruchirappalli;Tirunelveli;Tirupathur;Tiruppur;Tiruvannamalai;Vellore;Viluppuram;Virudhunagar|Telangana:Adilabad;Bhadradri Kothagudem;Hyderabad;Jagtial;Jangaon;Jayashankar Bhupalapally;Jogulamba Gadwal;Kamareddy;Karimnagar;Khammam;Komaram Bheem;Mahabubabad;Mahabubnagar;Mancherial;Medak;Medchal Malkajgiri;Mulugu;Nagarkurnool;Nalgonda;Narayanpet;Nirmal;Nizamabad;Peddapalli;Rajanna Sircilla;Ranga Reddy;Sangareddy;Siddipet;Suryapet;Vikarabad;Wanaparthy;Warangal Rural;Warangal Urban;Yadadri Bhuvanagiri|Tripura:Dhalai;Gomati;Khowai;North Tripura;Sipahijala;South Tripura;Unokoti;West Tripura|Uttar Pradesh:Agra;Aligarh;Ambedkar Nagar;Amethi;Amroha;Auraiya;Ayodhya;Azamgarh;Baghpat;Bahraich;Ballia;Balrampur;Banda;Barabanki;Bareilly;Basti;Bhadohi;Bijnor;Budaun;Bulandshahr;Chandauli;Chitrakoot;Deoria;Etah;Etawah;Farrukhabad;Fatehpur;Firozabad;Gautam Buddha Nagar;Ghaziabad;Ghazipur;Gonda;Gorakhpur;Hamirpur;Hapur;Hardoi;Hathras;Jalaun;Jaunpur;Jhansi;Kannauj;Kanpur Dehat;Kanpur Nagar;Kasganj;Kaushambi;Kushinagar;Lakhimpur Kheri;Lalitpur;Lucknow;Maharajganj;Mahoba;Mainpuri;Mathura;Mau;Meerut;Mirzapur;Moradabad;Muzaffarnagar;Pilibhit;Pratapgarh;Prayagraj;Rae Bareli;Rampur;Saharanpur;Sambhal;Sant Kabir Nagar;Shahjahanpur;Shamli;Shrawasti;Siddharthnagar;Sitapur;Sonbhadra;Sultanpur;Unnao;Varanasi|Uttarakhand:Almora;Bageshwar;Chamoli;Champawat;Dehradun;Haridwar;Nainital;Pauri Garhwal;Pithoragarh;Rudraprayag;Tehri Garhwal;Udham Singh Nagar;Uttarkashi|West Bengal:Alipurduar;Bankura;Birbhum;Cooch Behar;Dakshin Dinajpur;Darjeeling;Hooghly;Howrah;Jalpaiguri;Jhargram;Kalimpong;Kolkata;Malda;Murshidabad;Nadia;North 24 Parganas;Paschim Bardhaman;Paschim Medinipur;Purba Bardhaman;Purba Medinipur;Purulia;South 24 Parganas;Uttar Dinajpur";

export { GEO_ASP };
