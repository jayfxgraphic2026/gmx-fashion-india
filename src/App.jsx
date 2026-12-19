import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Search,ShoppingBag,Heart,User,Menu,Globe,ChevronDown,Plus,Minus,X,ArrowRight,Star,Truck,ShieldCheck,Package,Share2,MessageCircle,SlidersHorizontal,Check,MapPin,Mail} from 'lucide-react';
import seed from './catalog.json';
import gmxHeaderLogo from './gmx-indu-ropa-logo-header.jpg';
import gmxIntroLogo from './gmx-intro-logo-full-hd.png';
import gmxRoundEmblem from './gmx-round-brand-emblem.jpg';
import { supabase } from './supabase';
import { UI_TRANSLATIONS, LANGUAGE_OPTIONS, LANGUAGE_BY_COUNTRY } from './translations.js';
const countries=[['United States','USD','$','US'],['Canada','CAD','CA$','CA'],['Mexico','MXN','MX$','MX'],['United Kingdom','GBP','£','GB'],['Germany','EUR','€','DE'],['France','EUR','€','FR'],['Serbia','RSD','дин','RS']];
const STATE_OPTIONS={
 IN:['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh'],
 US:['Alabama','Alaska','Arizona','Arkansas','California','Colorado','Connecticut','Delaware','Florida','Georgia','Hawaii','Idaho','Illinois','Indiana','Iowa','Kansas','Kentucky','Louisiana','Maine','Maryland','Massachusetts','Michigan','Minnesota','Mississippi','Missouri','Montana','Nebraska','Nevada','New Hampshire','New Jersey','New Mexico','New York','North Carolina','North Dakota','Ohio','Oklahoma','Oregon','Pennsylvania','Rhode Island','South Carolina','South Dakota','Tennessee','Texas','Utah','Vermont','Virginia','Washington','West Virginia','Wisconsin','Wyoming','District of Columbia'],
 CA:['Alberta','British Columbia','Manitoba','New Brunswick','Newfoundland and Labrador','Northwest Territories','Nova Scotia','Nunavut','Ontario','Prince Edward Island','Quebec','Saskatchewan','Yukon'],
 AU:['Australian Capital Territory','New South Wales','Northern Territory','Queensland','South Australia','Tasmania','Victoria','Western Australia'],
 GB:['England','Northern Ireland','Scotland','Wales'],
 MX:['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de Mexico','Coahuila','Colima','Durango','Guanajuato','Guerrero','Hidalgo','Jalisco','Mexico','Michoacan','Morelos','Nayarit','Nuevo Leon','Oaxaca','Puebla','Queretaro','Quintana Roo','San Luis Potosi','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatan','Zacatecas']
};
const CITY_OPTIONS={
 US:['New York','Los Angeles','Chicago','Houston','Phoenix','Philadelphia','San Antonio','San Diego','Dallas','Austin','Miami','Seattle','San Francisco','Boston','Atlanta'],
 CA:['Toronto','Vancouver','Montreal','Calgary','Edmonton','Ottawa','Winnipeg','Quebec City','Halifax'],
 MX:['Ciudad de Mexico','Guadalajara','Monterrey','Puebla','Tijuana','Leon','Merida','Queretaro','Cancun'],
 GB:['London','Birmingham','Manchester','Glasgow','Liverpool','Leeds','Bristol','Edinburgh','Cardiff'],
 DE:['Berlin','Hamburg','Munich','Cologne','Frankfurt','Stuttgart','Dusseldorf'],
 FR:['Paris','Marseille','Lyon','Toulouse','Nice','Nantes','Bordeaux'],
 RS:['Belgrade','Novi Sad','Nis','Kragujevac','Subotica']
};
const countryByName=(name)=>countries.find(c=>c[0].toLowerCase()===String(name||'').toLowerCase());
const countryByCode=(code)=>countries.find(c=>c[3]===String(code||'').toUpperCase());
// Normalize legacy cart records so every saved product contributes at least one item.
const normalizeCartItems=(value)=>Array.isArray(value)?value.filter(item=>item&&typeof item==='object').map(item=>({...item,qty:Math.max(1,Number(item.qty??item.quantity)||1)})):[];
const COLLECTIONS=[
 {name:'Luxury Premium Apparels & Layering',description:'Fine Pashmina Shawls, Shrugs, Ponchos, Long Kaftans and matching Cord Sets, selected for refined style and comfortable layering.'},
 {name:'Fine Jewelry Collection',description:'A curated collection of traditional Jhumkas and magnificent Heritage Necklaces.'},
 {name:'Spiritual & Puja Essentials',description:'Tulsi and Rudraksha Malas, Ritual Shankh (Conch Shells), Ceremonial Dhotis, Devotional Kurtas, Chanting Potlis, Om Bracelets and Sacred Altar Tapestries.'},
 {name:'Modern Western & Streetwear',description:"Heavy-grain Men's Leather Jackets, Winter Coats, Sweaters, Heavyweight Hoodies, and all-season Tracksuits and Pajamas."},
 {name:'Cultural & Multireligious Lines',description:'Japanese Fusion Kurtas, premium embroidered Punjabi Juttis, tailored Abayas, Hijabs, plush Velvet Prayer Mats and traditional Topis.'},
 {name:'Aromatics & Lifestyle Fragrances',description:'Non-alcoholic Attars and Perfumes, natural hand-rolled Agarbatti sticks and brass holders.'},
 {name:'Indian Handicrafts',description:'Discover handcrafted Indian decor, artisan-made utility pieces, traditional craftwork and distinctive handmade gifts.'},
 {name:'Home Decor & Heritage Furnishings',description:'Explore heritage-inspired home accents, embroidered cushions, decorative textiles, brass lanterns and artisan furnishings that bring Indian craftsmanship into your living spaces.'}
];
const cats=['All Collections',...COLLECTIONS.map(c=>c.name)];
const CATEGORY_THUMBNAILS={
 'Luxury Premium Apparels & Layering':'/category-thumbnails/01_Luxury_Premium_Apparels_Layering.jpg',
 'Fine Jewelry Collection':'/category-thumbnails/02_Fine_Jewelry_Collection.jpg',
 'Spiritual & Puja Essentials':'/category-thumbnails/03_Spiritual_Puja_Essentials.jpg',
 'Modern Western & Streetwear':'/category-thumbnails/04_Modern_Western_Streetwear.jpg',
 'Cultural & Multireligious Lines':'/category-thumbnails/05_Cultural_Multireligious_Lines.jpg',
 'Aromatics & Lifestyle Fragrances':'/category-thumbnails/06_Aromatics_Lifestyle_Fragrances.jpg',
 'Indian Handicrafts':'/category-thumbnails/07_Indian_Handicrafts.jpg',
 'Home Decor & Heritage Furnishings':'/category-thumbnails/08_Home_Decor_Heritage_Furnishings.png'
};
const westernTerms=/leather jacket|winter coat|coat|sweater|hoodie|tracksuit|track suit|pajama|streetwear/i;
function collectionForProduct(p){
 const stored=String(p.category||'').trim();
 const exact=COLLECTIONS.find(c=>c.name.toLowerCase()===stored.toLowerCase());
 if(exact)return exact.name;
 const raw=stored.toLowerCase();
 const words=`${p.name||''} ${p.subcategory||''} ${p.description||''}`.toLowerCase();
 const combined=raw+' '+words;
 if(/indian handicrafts|handicraft|handcrafted|handmade craft|artisan craft/.test(combined))return 'Indian Handicrafts';
 if(/jewell|jhumka|necklace|earring|bracelet|pendant/.test(combined))return 'Fine Jewelry Collection';
 if(/perfume|attar|fragrance|agarbatti|incense|brass holder/.test(combined))return 'Aromatics & Lifestyle Fragrances';
 if(/puja|spiritual|rudraksha|tulsi|shankh|conch|dhoti|chanting|altar|om mala/.test(combined))return 'Spiritual & Puja Essentials';
 if(/muslim|abaya|hijab|prayer mat|topi|punjabi jutti|japanese fusion/.test(combined))return 'Cultural & Multireligious Lines';
 if(westernTerms.test(words)||/leather/.test(raw))return 'Modern Western & Streetwear';
 if(/women|men|apparel|clothing|shawl|shrug|poncho|kaftan|cord set/.test(combined))return 'Luxury Premium Apparels & Layering';
 return 'Cultural & Multireligious Lines';
}
function normalizeProduct(p){return {...p,category:collectionForProduct(p)};}
function productSlug(p){const name=String(p?.name||'product').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return `${name||'product'}-${String(p?.id||'').replace(/[^a-zA-Z0-9-]/g,'')}`;}
function productPath(p){return `/products/${productSlug(p)}`;}
function productImageCandidates(product){
 const raw=[product?.images,product?.image,product?.image_url,product?.imageUrl,product?.image_urls,product?.imageUrls];
 const urls=[];
 for(const value of raw){
  if(Array.isArray(value))urls.push(...value);
  else if(typeof value==='string'&&value.trim()){
   const text=value.trim();
   if((text.startsWith('[')&&text.endsWith(']'))){try{const parsed=JSON.parse(text);if(Array.isArray(parsed))urls.push(...parsed);else urls.push(text);}catch{urls.push(text);}}
   else urls.push(text);
  }
 }
 return [...new Set(urls.filter(value=>typeof value==='string'&&value.trim()).map(value=>value.trim()))];
}
function localizedProduct(product, language){const entry=product?.translations?.[language]||{};return {...product,name:entry.name||product.name,description:entry.description||product.description,category:entry.category||product.category,subcategory:entry.subcategory||product.subcategory};}
const collectionDescription=(name)=>COLLECTIONS.find(c=>c.name===name)?.description||'Explore the complete GMX INDU ROPA TRADING collection.';
function needsVariants(p){const text=`${p.name||''} ${p.subcategory||''}`;return p.category==='Luxury Premium Apparels & Layering'||p.category==='Modern Western & Streetwear'||(p.category==='Cultural & Multireligious Lines'&&/kurta|abaya|hijab|jutti|topi|apparel|clothing/i.test(text));}
const money=(n,c)=>{let rates={USD:1,CAD:1.39,MXN:17.2,GBP:.79,EUR:.92,RSD:108};let symbols={USD:'$',CAD:'CA$',MXN:'MX$',GBP:'£',EUR:'€',RSD:'дин '};return symbols[c]+(n*rates[c]).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2})};

function translateUiText(value, language){
 const dictionary=UI_TRANSLATIONS[language]||{};
 const raw=String(value??'');
 const trimmed=raw.trim();
 if(!trimmed)return raw;
 let translated=dictionary[trimmed];
 if(!translated){
  const productDescription=trimmed.match(/^(.+?), thoughtfully selected in India for customers around the world\. Explore product details, material and care information before ordering\.$/);
  if(productDescription){
   const translatedName=dictionary[productDescription[1]]||productDescription[1];
   const endings={
    'Español':', seleccionado cuidadosamente en India para clientes de todo el mundo. Explora los detalles del producto, el material y la información de cuidado antes de realizar el pedido.',
    'Español (España)':', seleccionado cuidadosamente en India para clientes de todo el mundo. Consulta los detalles del producto, el material y las instrucciones de cuidado antes de realizar el pedido.',
    'Español (México)':', seleccionado cuidadosamente en India para clientes de todo el mundo. Revisa los detalles del producto, el material y las instrucciones de cuidado antes de hacer tu pedido.',
    'Français':', soigneusement sélectionné en Inde pour des clients du monde entier. Consultez les détails du produit, la matière et les conseils d’entretien avant de commander.',
    'Deutsch':', sorgfältig in Indien für Kunden auf der ganzen Welt ausgewählt. Entdecken Sie Produktdetails, Material und Pflegehinweise vor der Bestellung.',
    'Italiano':', selezionato con cura in India per clienti di tutto il mondo. Scopri i dettagli del prodotto, il materiale e le informazioni sulla cura prima di ordinare.',
    'Português':', cuidadosamente selecionado na Índia para clientes de todo o mundo. Consulte os detalhes do produto, o material e as informações de conservação antes de encomendar.',
    'Nederlands':', zorgvuldig geselecteerd in India voor klanten over de hele wereld. Bekijk productdetails, materiaal en onderhoudsinformatie voordat u bestelt.',
    'Polski':', starannie wybrany w Indiach dla klientów na całym świecie. Przed zamówieniem sprawdź szczegóły produktu, materiał i informacje dotyczące pielęgnacji.',
    'Svenska':', noggrant utvald i Indien för kunder över hela världen. Läs produktinformation, material och skötselråd innan du beställer.',
    'Norsk':', nøye utvalgt i India for kunder over hele verden. Se produktdetaljer, materiale og vedlikeholdsinformasjon før du bestiller.',
    'Dansk':', nøje udvalgt i Indien til kunder over hele verden. Se produktoplysninger, materiale og plejeinformation, før du bestiller.',
    'Ελληνικά':', επιλεγμένο προσεκτικά στην Ινδία για πελάτες σε όλο τον κόσμο. Δείτε τις λεπτομέρειες, το υλικό και τις οδηγίες φροντίδας πριν από την παραγγελία.',
    'Română':', selectat cu grijă în India pentru clienți din întreaga lume. Consultați detaliile produsului, materialul și informațiile de îngrijire înainte de comandă.',
    'Čeština':', pečlivě vybraný v Indii pro zákazníky po celém světě. Před objednáním si prohlédněte podrobnosti o produktu, materiál a pokyny k péči.',
    'Suomi':', huolellisesti Intiassa valittu asiakkaille kaikkialla maailmassa. Tutustu tuotetietoihin, materiaaliin ja hoito-ohjeisiin ennen tilaamista.',
    'Hrvatski':', pažljivo odabran u Indiji za kupce diljem svijeta. Prije narudžbe provjerite pojedinosti o proizvodu, materijal i upute za održavanje.',
    'Български':', внимателно подбран в Индия за клиенти по целия свят. Разгледайте подробностите за продукта, материала и инструкциите за поддръжка преди поръчка.',
    'Українська':', ретельно відібраний в Індії для клієнтів у всьому світі. Перегляньте відомості про товар, матеріал та рекомендації з догляду перед замовленням.',
    'Türkçe':', dünyanın dört bir yanındaki müşteriler için Hindistan’da özenle seçildi. Sipariş vermeden önce ürün ayrıntılarını, malzemeyi ve bakım bilgilerini inceleyin.',
    'Srpski':', pažljivo odabran u Indiji za kupce širom sveta. Pre naručivanja pogledajte detalje proizvoda, materijal i informacije o održavanju.',
    'Magyar':', gondosan válogatva Indiában a világ minden táján élő vásárlók számára. Rendelés előtt tekintse meg a termék részleteit, anyagát és ápolási útmutatóját.'
   };
   const ending=endings[language];
   if(ending)translated=translatedName+ending;
  }
 }
 if(!translated)return raw;
 const start=raw.indexOf(trimmed);
 return raw.slice(0,start)+translated+raw.slice(start+trimmed.length);
}

export default function App(){
 const noticeTimer=useRef(null);
 const [showLogoIntro,setShowLogoIntro]=useState(true);
 useEffect(()=>{const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;const timer=window.setTimeout(()=>setShowLogoIntro(false),reducedMotion?250:2300);return()=>window.clearTimeout(timer);},[]);
 const [heroSlide,setHeroSlide]=useState(1);
 const [heroTransition,setHeroTransition]=useState(true);
 useEffect(()=>{const timer=window.setInterval(()=>{setHeroTransition(true);setHeroSlide(current=>current+1);},4000);return()=>window.clearInterval(timer);},[]);
 const handleHeroTransitionEnd=(event)=>{if(event&&(event.target!==event.currentTarget||event.propertyName!=='transform'))return;if(heroSlide===5){setHeroTransition(false);setHeroSlide(1);}else if(heroSlide===0){setHeroTransition(false);setHeroSlide(4);}};
 const[lang,setLang]=useState(()=>{
  try{
   const manual=localStorage.getItem('gmxLanguageManual')==='1';
   const saved=localStorage.getItem('gmxLanguage');
   return manual&&saved&&UI_TRANSLATIONS[saved]?saved:'English';
  }catch{return 'English';}
 });
 useEffect(()=>{
  let alive=true;
  try{if(localStorage.getItem('gmxLanguageManual')==='1')return;}catch{}
  const browserLanguages=(navigator.languages||[navigator.language||'en']).map(value=>String(value).toLowerCase());
  const languageFromBrowser=()=>{
   for(const value of browserLanguages){
    const code=value.split('-')[0];
    const match=LANGUAGE_OPTIONS.find(option=>String(option.code).toLowerCase()===value)||LANGUAGE_OPTIONS.find(option=>String(option.code).split('-')[0]===code);
    if(match&&match.value!=='English')return match.value;
   }
   return 'English';
  };
  const chooseCountryLanguage=(countryCode)=>{
   const code=String(countryCode||'').trim().toUpperCase();
   let detected=LANGUAGE_BY_COUNTRY[code];
   if(code==='CA')detected=browserLanguages.some(value=>value.startsWith('fr'))?'Français':'English';
   if(code==='CH'||code==='BE'){
    const supported=languageFromBrowser();
    if(supported!=='English')detected=supported;
   }
   if(detected&&UI_TRANSLATIONS[detected])setLang(detected);
   else setLang(languageFromBrowser());
  };
  // Separate language-only lookup; the original currency lookup below remains unchanged.
  fetch('https://ipapi.co/country/')
   .then(response=>{if(!response.ok)throw new Error('Language country lookup unavailable');return response.text();})
   .then(code=>{if(alive)chooseCountryLanguage(code);})
   .catch(()=>{if(alive)setLang(languageFromBrowser());});
  return()=>{alive=false;};
 },[]);
 useEffect(()=>{
  try{localStorage.setItem('gmxLanguage',lang);}catch{}
  const root=document.documentElement;
  const languageMeta=LANGUAGE_OPTIONS.find(option=>option.value===lang)||LANGUAGE_OPTIONS[0];
  root.lang=languageMeta.code;
  root.dir=languageMeta.dir;
  const applyTranslations=()=>{
   const dict=UI_TRANSLATIONS[lang]||{};
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   let node;
   while((node=walker.nextNode())){
    if(!node.__gmxOriginalText)node.__gmxOriginalText=node.nodeValue;
    const original=node.__gmxOriginalText;
    const nextText=translateUiText(original,lang);
    if(node.nodeValue!==nextText)node.nodeValue=nextText;
   }
   document.querySelectorAll('input[placeholder],textarea[placeholder],button[aria-label],img[alt]').forEach(el=>{
    ['placeholder','aria-label','alt'].forEach(attr=>{
     if(!el.hasAttribute(attr))return;
     const key='__gmxOriginal_'+attr;
     if(!el[key])el[key]=el.getAttribute(attr);
     const nextValue=translateUiText(el[key],lang);
     if(el.getAttribute(attr)!==nextValue)el.setAttribute(attr,nextValue);
    });
   });
  };
  applyTranslations();
  const observer=new MutationObserver(()=>applyTranslations());
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','alt']});
  return()=>observer.disconnect();
 },[lang]);

 const[catalog,setCatalog]=useState(()=>seed.map(normalizeProduct));
 useEffect(()=>{let alive=true;async function loadProducts(){const {data,error}=await supabase.from('products').select('*').eq('active',true).order('created_at',{ascending:false});if(!alive)return;if(!error&&Array.isArray(data)&&data.length){const normalized=data.map(p=>{let imageList=Array.isArray(p.images)?p.images:[];if(!imageList.length&&typeof p.images==='string'){try{const parsed=JSON.parse(p.images);if(Array.isArray(parsed))imageList=parsed;}catch{imageList=p.images.split(',').map(x=>x.trim()).filter(Boolean);}}const allImages=[...new Set([...imageList,p.image].filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim()))];return normalizeProduct({...p,images:allImages,image:allImages[0]||p.image||'',rating:p.rating??0,reviews:p.reviews??0,subcategory:p.subcategory||'',description:p.description||'',origin:p.origin||'India',stock:p.stock??0});});setCatalog(normalized);}else if(error){console.error('Supabase product load failed:',error.message);}setCatalogLoading(false);}loadProducts();return()=>{alive=false};},[]);
 const[catalogLoading,setCatalogLoading]=useState(true);
 const[items,setItems]=useState(()=>{try{return normalizeCartItems(JSON.parse(localStorage.getItem('gmxCart')||'[]'))}catch{return[]}}),[wish,setWish]=useState(()=>JSON.parse(localStorage.gmxWish||'[]')),[country,setCountry]=useState('USD'),[countryManuallySelected,setCountryManuallySelected]=useState(false),[search,setSearch]=useState(''),[cat,setCat]=useState('All Collections'),[sort,setSort]=useState('Featured'),[cartOpen,setCartOpen]=useState(false),[active,setActive]=useState(null),[activeImageIndex,setActiveImageIndex]=useState(0),[qty,setQty]=useState(1),[notice,setNotice]=useState(''),[page,setPage]=useState('home'),[mobile,setMobile]=useState(false),[filter,setFilter]=useState(false),[email,setEmail]=useState(''),[activeVariants,setActiveVariants]=useState([]),[selectedSize,setSelectedSize]=useState(''),[selectedColor,setSelectedColor]=useState(''),[variantLoading,setVariantLoading]=useState(false),
 [authUser,setAuthUser]=useState(null),[authMode,setAuthMode]=useState('login'),
 [authName,setAuthName]=useState(''),[authEmail,setAuthEmail]=useState(''),
 [authPassword,setAuthPassword]=useState(''),[authBusy,setAuthBusy]=useState(false),
 [authMessage,setAuthMessage]=useState(''),
 [customerProfile,setCustomerProfile]=useState({full_name:'',phone:''}),
 [profileBusy,setProfileBusy]=useState(false),[addresses,setAddresses]=useState([]),
 [addressForm,setAddressForm]=useState({label:'Home',recipient_name:'',phone:'',address_line1:'',address_line2:'',city:'',state:'',postal_code:'',country:'India',is_default:false}),
 [editingAddressId,setEditingAddressId]=useState(null),[addressFormOpen,setAddressFormOpen]=useState(false),[addressBusy,setAddressBusy]=useState(false),
 [orderHistory,setOrderHistory]=useState([]),[orderItemsById,setOrderItemsById]=useState({}),[ordersBusy,setOrdersBusy]=useState(false),
 [selectedAddressId,setSelectedAddressId]=useState(''),[guestDetails,setGuestDetails]=useState({name:'',email:'',phone:'',address_line1:'',address_line2:'',city:'',state:'',postal_code:'',country:'United States'}),[orderBusy,setOrderBusy]=useState(false),[lastPlacedOrder,setLastPlacedOrder]=useState(null),[shippingSetting,setShippingSetting]=useState(null),[shippingLoading,setShippingLoading]=useState(false),[shippingLoadError,setShippingLoadError]=useState(''),[trackOrderQuery,setTrackOrderQuery]=useState(''),[trackOrderResult,setTrackOrderResult]=useState(null),[trackOrderMessage,setTrackOrderMessage]=useState(''),[policyPage,setPolicyPage]=useState(''),[selectedPaymentMethod,setSelectedPaymentMethod]=useState('mercadopago'),[paymentReference,setPaymentReference]=useState('');
 const [checkoutAddressWarning,setCheckoutAddressWarning]=useState('');
 const [loadingAction,setLoadingAction]=useState('');
 const [cartFlights,setCartFlights]=useState([]);
 const cartFlightTimers=useRef([]);
 const cartFlightSequence=useRef(0);
 const actionTimer=useRef(null);
 useEffect(()=>{
  let mounted=true;
  supabase.auth.getSession().then(({data})=>{if(mounted)setAuthUser(data?.session?.user||null);});
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{setAuthUser(session?.user||null);});
  return ()=>{mounted=false;subscription?.unsubscribe();};
 },[]);
 // Keep the cart badge and drawer synchronized with the single persisted cart.
 useEffect(()=>{
  const syncCart=()=>{try{const saved=normalizeCartItems(JSON.parse(localStorage.getItem('gmxCart')||'[]'));localStorage.setItem('gmxCart',JSON.stringify(saved));setItems(saved);}catch{setItems([]);}};
  window.addEventListener('storage',syncCart);
  window.addEventListener('gmx-cart-updated',syncCart);
  syncCart();
  return()=>{window.removeEventListener('storage',syncCart);window.removeEventListener('gmx-cart-updated',syncCart);};
 },[]);
 useEffect(()=>{let alive=true; if(countryManuallySelected)return; fetch('https://ipapi.co/json/').then(r=>{if(!r.ok)throw new Error('Country lookup unavailable');return r.json();}).then(info=>{if(!alive)return;const found=countryByCode(info?.country_code);if(found)setCountry(found[1]);}).catch(()=>{});return()=>{alive=false;};},[countryManuallySelected]);
 const categoryReturnRef=useRef({page:'home',cat:'All Collections',scrollY:0});
 const skipNextScrollRef=useRef(false);
 useEffect(()=>{if(skipNextScrollRef.current){skipNextScrollRef.current=false;return;}if(page==='shop')window.scrollTo({top:0,behavior:'smooth'});},[page,cat]);
 useEffect(()=>{
  let alive=true;
  async function loadCustomerData(){
   if(!authUser){setCustomerProfile({full_name:'',phone:''});setAddresses([]);return;}
   const [profileResult,addressResult]=await Promise.all([
    supabase.from('customer_profiles').select('full_name,phone').eq('user_id',authUser.id).maybeSingle(),
    supabase.from('customer_addresses').select('*').eq('user_id',authUser.id).order('created_at',{ascending:false})
   ]);
   if(!alive)return;
   if(profileResult.error) setAuthMessage('Profile could not be loaded: '+profileResult.error.message);
   else setCustomerProfile({full_name:profileResult.data?.full_name||authUser.user_metadata?.full_name||'',phone:profileResult.data?.phone||''});
   if(addressResult.error) setAuthMessage('Addresses could not be loaded: '+addressResult.error.message);
   else setAddresses(addressResult.data||[]);
  }
  loadCustomerData();
  return()=>{alive=false;};
 },[authUser]);
 useEffect(()=>{
  let alive=true;
  async function loadOrderHistory(){
   if(!authUser){setOrderHistory([]);setOrderItemsById({});return;}
   setOrdersBusy(true);
   const {data,error}=await supabase.from('orders').select('*').eq('user_id',authUser.id).order('created_at',{ascending:false});
   if(!alive)return;
   if(error){showNotice('Order history could not be loaded: '+error.message);setOrderHistory([]);setOrderItemsById({});setOrdersBusy(false);return;}
   const rows=data||[];setOrderHistory(rows);
   if(rows.length){
    const {data:lineRows,error:lineError}=await supabase.from('order_items').select('*').in('order_id',rows.map(o=>o.id));
    if(!alive)return;
    if(lineError)showNotice('Order items could not be loaded: '+lineError.message);
    else{const grouped={};(lineRows||[]).forEach(line=>{(grouped[line.order_id] ||= []).push(line);});setOrderItemsById(grouped);}
   }else setOrderItemsById({});
   setOrdersBusy(false);
  }
  loadOrderHistory();
  return()=>{alive=false;};
 },[authUser]);
 const selectedAddress=addresses.find(a=>String(a.id)===String(selectedAddressId));
 const fxRates={USD:1,CAD:1.39,MXN:17.2,GBP:.79,EUR:.92,RSD:108};
  const currencyCodeOf=(value)=>{const match=String(value||'USD').trim().match(/[A-Za-z]{3}/);return match?match[0].toUpperCase():'USD';};
 const countryCodes={'united states':'US','usa':'US','us':'US','canada':'CA','ca':'CA','mexico':'MX','mx':'MX','united kingdom':'GB','uk':'GB','gb':'GB','germany':'DE','de':'DE','france':'FR','fr':'FR','serbia':'RS','rs':'RS','india':'IN','in':'IN'};
 const destinationCode=(selectedAddress?.country||'').trim().toLowerCase();
 useEffect(()=>{
  let alive=true;
  async function fetchShipping(){
   setShippingSetting(null);setShippingLoadError('');
   if(!selectedAddress?.country)return;
   setShippingLoading(true);
   const code=countryCodes[destinationCode]||countryByName(selectedAddress.country)?.[3]||destinationCode.toUpperCase();
   const {data,error}=await supabase.from('shipping_settings').select('*').eq('country_code',code).eq('active',true).maybeSingle();
   if(!alive)return;
   if(error)setShippingLoadError('Shipping rate could not be loaded: '+error.message);
   else if(data)setShippingSetting(data);
   else setShippingLoadError('Shipping rate for '+(selectedAddress.country||code)+' is not configured yet. Our team will confirm it before payment.');
   setShippingLoading(false);
  }
  fetchShipping();return()=>{alive=false;};
 },[selectedAddressId,selectedAddress?.country]);
 const checkoutSubtotal=Number(items.reduce((sum,p)=>sum+(Number(p.price)||0)*Number(p.qty||1),0));
 const shippingRateCurrency=shippingSetting?currencyCodeOf(shippingSetting.currency):'USD';
 // Keep checkout calculations in the app's base currency (USD); money() converts for display.
 const shippingAmount=shippingSetting?Number(shippingSetting.shipping_charge||0)/(fxRates[shippingRateCurrency]||1):0;
 const dutyAmount=shippingSetting?checkoutSubtotal*Number(shippingSetting.duty_percent||0)/100:0;
 const freeShippingMinimum=shippingSetting?.free_shipping_minimum==null?null:Number(shippingSetting.free_shipping_minimum)/(fxRates[shippingRateCurrency]||1);
 const freeShippingReached=freeShippingMinimum!==null&&checkoutSubtotal>=freeShippingMinimum;
 const checkoutShipping=freeShippingReached?0:shippingAmount;
 const checkoutDuty=dutyAmount;
 const checkoutGrandTotal=Number((checkoutSubtotal+checkoutShipping+checkoutDuty).toFixed(2));
 function openCheckout(){
  if(!items.length){showNotice('Your bag is empty.');return;}
  const preferred=addresses.find(a=>a.is_default)||addresses[0];
  if(authUser&&preferred)setSelectedAddressId(preferred.id);
  setCheckoutAddressWarning('');setCartOpen(false);setPage('checkout');
 }
 async function placeCustomerOrder(){
  if(!items.length){showNotice('Your bag is empty.');return;}
  const address=authUser?addresses.find(a=>String(a.id)===String(selectedAddressId)):{label:'Guest',recipient_name:guestDetails.name,phone:guestDetails.phone,address_line1:guestDetails.address_line1,address_line2:guestDetails.address_line2,city:guestDetails.city,state:guestDetails.state,postal_code:guestDetails.postal_code,country:guestDetails.country};
  const requiredAddressFields=[['recipient_name','name'],['phone','phone number'],['address_line1','street address'],['city','city'],['state','state / province'],['postal_code','postal / ZIP code'],['country','country']];
  const missingAddressFields=requiredAddressFields.filter(([field])=>!String(address?.[field]??'').trim()).map(([,label])=>label);
  const missingEmail=!authUser&&!String(guestDetails.email||'').trim();
  if(!address||missingAddressFields.length||missingEmail){
   setCheckoutAddressWarning(!address?'Please select a saved delivery address or add a new address before continuing.':missingEmail?'Please enter your email address before continuing.':`Please complete your delivery details: ${missingAddressFields.join(', ')}.`);
   window.setTimeout(()=>document.getElementById('gmx-checkout-address')?.scrollIntoView({behavior:'smooth',block:'center'}),60);
   return;
  }
  setCheckoutAddressWarning('');
  if(items.some(p=>!Number.isFinite(Number(p.price))||Number(p.price)<=0)){showNotice('A product has no confirmed price. Please contact our team before ordering.');return;}
  setOrderBusy(true);
  try{
   let orderUser=authUser;
   if(!orderUser){const {data:anonymousData,error:anonymousError}=await supabase.auth.signInAnonymously();if(anonymousError)throw new Error('Guest checkout is not enabled on the Supabase project. Enable Anonymous Sign-ins in Supabase Authentication settings, then try again.');orderUser=anonymousData?.user||anonymousData?.session?.user;if(!orderUser)throw new Error('Guest session could not be created. Please try again.');}
   const rates={USD:1,CAD:1.39,MXN:17.2,GBP:.79,EUR:.92,RSD:108};
   const rate=rates[country]||1;
   const subtotal=Number((items.reduce((sum,p)=>sum+(Number(p.price)||0)*Number(p.qty||1),0)*rate).toFixed(2));
   const orderShippingSetting=shippingSetting;
   const orderShippingCurrency=orderShippingSetting?currencyCodeOf(orderShippingSetting.currency):'USD';
   const orderFreeShippingMinimum=orderShippingSetting?.free_shipping_minimum==null?null:Number(orderShippingSetting.free_shipping_minimum)*(rates[country]||1)/(rates[orderShippingCurrency]||1);
   const shipping=orderShippingSetting?(orderFreeShippingMinimum!==null&&subtotal>=orderFreeShippingMinimum?0:Number(orderShippingSetting.shipping_charge||0)*(rates[country]||1)/(rates[orderShippingCurrency]||1)):0;
   const tax=orderShippingSetting?Number((subtotal*Number(orderShippingSetting.duty_percent||0)/100).toFixed(2)):0;
   const total=Number((subtotal+shipping+tax).toFixed(2));
   const countryName=address.country||((countries.find(c=>c[1]===country)||[])[0]||'');
   const orderNumber='GMX-'+new Date().toISOString().replace(/[-:T.Z]/g,'').slice(0,14)+'-'+Math.random().toString(36).slice(2,6).toUpperCase();
   const shippingAddress={label:address.label||'Delivery',recipient_name:address.recipient_name,phone:address.phone,address_line1:address.address_line1,address_line2:address.address_line2||'',city:address.city,state:address.state,postal_code:address.postal_code,country:address.country};
   const orderPayload={order_number:orderNumber,status:'Pending',payment_method:'mercadopago',payment_status:'Pending',payment_reference:null,customer_email:authUser?.email||guestDetails.email,country:countryName,currency:country,subtotal,shipping,tax,total,shipping_address:shippingAddress,user_id:orderUser.id};
   const {data:createdOrder,error:orderError}=await supabase.from('orders').insert(orderPayload).select('id,order_number,status,created_at,total,currency').single();
   if(orderError)throw orderError;
   const orderLines=items.map(p=>({order_id:createdOrder.id,product_id:p.id,product_name:p.name,quantity:Number(p.qty||1),unit_price:Number((Number(p.price)*rate).toFixed(2)),variant_id:p.variantId||null,variant_size:p.variantSize||null,variant_color:p.variantColor||null,variant_sku:p.variantSku||null}));
   const {error:itemsError}=await supabase.from('order_items').insert(orderLines);
   if(itemsError){await supabase.from('orders').delete().eq('id',createdOrder.id).eq('user_id',orderUser.id);throw itemsError;}
   const confirmed={...createdOrder,order_number:createdOrder.order_number||orderNumber,status:'Pending',total,currency:country,shipping_address:shippingAddress};
   setLastPlacedOrder({...confirmed,payment_method:'mercadopago',payment_status:'Pending',payment_reference:null});setPaymentReference('');setItems([]);localStorage.setItem('gmxCart','[]');window.dispatchEvent(new Event('gmx-cart-updated'));setPage('order-success');showNotice('Order saved. Tap OPEN MERCADO PAGO to continue your payment.');
   const {data:updatedOrders}=await supabase.from('orders').select('*').eq('user_id',orderUser.id).order('created_at',{ascending:false});
   if(updatedOrders)setOrderHistory(updatedOrders);
   const {data:updatedLines}=await supabase.from('order_items').select('*').eq('order_id',createdOrder.id);
   if(updatedLines)setOrderItemsById(prev=>({...prev,[createdOrder.id]:updatedLines}));
  }catch(error){console.error('Order placement failed:',error);showNotice('Order could not be placed: '+(error?.message||'Please try again.'));}
  finally{setOrderBusy(false);}
 }
 async function saveCustomerProfile(e){
  e.preventDefault();if(!authUser)return;setProfileBusy(true);setAuthMessage('');
  const {error}=await supabase.from('customer_profiles').upsert({user_id:authUser.id,full_name:customerProfile.full_name.trim(),phone:customerProfile.phone.trim(),updated_at:new Date().toISOString()},{onConflict:'user_id'});
  setProfileBusy(false);
  setAuthMessage(error?'Profile save failed: '+error.message:'Your profile has been saved.');
 }
 function startNewAddress(){setEditingAddressId(null);setAddressForm({label:'Home',recipient_name:customerProfile.full_name||'',phone:customerProfile.phone||'',address_line1:'',address_line2:'',city:'',state:'',postal_code:'',country:(countries.find(c=>c[1]===country)||countries.find(c=>c[1]==='IN'))[0],is_default:addresses.length===0});setAddressFormOpen(true);}
 function startEditAddress(a){setEditingAddressId(a.id);setAddressForm({label:a.label||'Home',recipient_name:a.recipient_name||'',phone:a.phone||'',address_line1:a.address_line1||'',address_line2:a.address_line2||'',city:a.city||'',state:a.state||'',postal_code:a.postal_code||'',country:a.country||'India',is_default:!!a.is_default});setAddressFormOpen(true);}
 async function saveCustomerAddress(e){
  e.preventDefault();if(!authUser)return;setAddressBusy(true);setAuthMessage('');
  try{
   if(addressForm.is_default){const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',authUser.id);if(clearError)throw clearError;}
   const payload={...addressForm,user_id:authUser.id,label:addressForm.label.trim(),recipient_name:addressForm.recipient_name.trim(),phone:addressForm.phone.trim(),address_line1:addressForm.address_line1.trim(),address_line2:addressForm.address_line2.trim()||null,city:addressForm.city.trim(),state:addressForm.state.trim(),postal_code:addressForm.postal_code.trim(),country:addressForm.country.trim(),updated_at:new Date().toISOString()};
   const result=editingAddressId?await supabase.from('customer_addresses').update(payload).eq('id',editingAddressId).eq('user_id',authUser.id):await supabase.from('customer_addresses').insert(payload);
   if(result.error)throw result.error;
   const {data,error}=await supabase.from('customer_addresses').select('*').eq('user_id',authUser.id).order('created_at',{ascending:false});if(error)throw error;
   setAddresses(data||[]);setAddressFormOpen(false);setEditingAddressId(null);setAuthMessage(editingAddressId?'Address updated successfully.':'Address saved successfully.');
  }catch(error){setAuthMessage('Address save failed: '+(error?.message||'Please try again.'));}
  finally{setAddressBusy(false);}
 }
 async function deleteCustomerAddress(id){
  if(!authUser||!window.confirm('Delete this delivery address?'))return;
  const {error}=await supabase.from('customer_addresses').delete().eq('id',id).eq('user_id',authUser.id);
  if(error){setAuthMessage('Address delete failed: '+error.message);return;}
  setAddresses(prev=>prev.filter(a=>a.id!==id));setAuthMessage('Address deleted.');
 }
 async function makeDefaultAddress(id){
  if(!authUser)return;setAddressBusy(true);
  const {error:clearError}=await supabase.from('customer_addresses').update({is_default:false}).eq('user_id',authUser.id);
  if(clearError){setAuthMessage('Could not update default address: '+clearError.message);setAddressBusy(false);return;}
  const {error}=await supabase.from('customer_addresses').update({is_default:true,updated_at:new Date().toISOString()}).eq('id',id).eq('user_id',authUser.id);
  if(error)setAuthMessage('Could not update default address: '+error.message);
  else{setAddresses(prev=>prev.map(a=>({...a,is_default:a.id===id})));setAuthMessage('Default delivery address updated.');}
  setAddressBusy(false);
 }
 async function submitCustomerAuth(e){
  e.preventDefault();setAuthBusy(true);setAuthMessage('');
  try{
   if(authMode==='signup'){
    const {data,error}=await supabase.auth.signUp({
     email:authEmail.trim(),password:authPassword,
     options:{data:{full_name:authName.trim()}}
    });
    if(error)throw error;
    if(data?.session){setAuthUser(data.user);setAuthMessage('Account created successfully.');showNotice('Account successfully created!');}
    else{setAuthMessage('Registration received. Please check your email for the confirmation link, then log in.');showNotice('Account created! Please verify your email.');setAuthMode('login');}
   }else{
    const {data,error}=await supabase.auth.signInWithPassword({email:authEmail.trim(),password:authPassword});
    if(error)throw error;
    setAuthUser(data.user);setAuthMessage('You are now logged in.');
   }
  }catch(error){setAuthMessage(error?.message||'Unable to complete sign in. Please try again.');}
  finally{setAuthBusy(false);}
 }
 async function customerLogout(){
  const {error}=await supabase.auth.signOut();
  if(error){setAuthMessage(error.message);return;}
  setAuthUser(null);setAuthPassword('');setAuthMessage('You have been logged out.');
 }
 function openFooterPage(label){
  if(label==='Track My Order'){
   setTrackOrderQuery('');setTrackOrderResult(null);setTrackOrderMessage('');
   if(!authUser){setPage('account');showNotice('Please log in to view and track your orders.');return;}
   setPage('track-order');return;
  }
  setPolicyPage(label);setPage('policy');
 }
 function findCustomerOrder(e){
  e.preventDefault();
  const query=trackOrderQuery.trim().toLowerCase();
  if(!query){setTrackOrderMessage('Please enter your order number.');setTrackOrderResult(null);return;}
  const found=orderHistory.find(o=>String(o.order_number||'').trim().toLowerCase()===query||String(o.tracking_number||'').trim().toLowerCase()===query);
  setTrackOrderResult(found||null);
  setTrackOrderMessage(found?'Order found.': 'No matching order was found in your account. Check the order number and try again.');
 }
 const activeCollection=cat;
 const isCategoryView=page==='shop' && cat!=='All Collections';
 const products=useMemo(()=>catalog.map(p=>localizedProduct(p,lang)).filter(p=>(activeCollection==='All Collections'||p.category===activeCollection)&&(`${p.name} ${p.category} ${p.subcategory}`).toLowerCase().includes(search.toLowerCase())).sort((a,b)=>sort==='Price: Low to High'?(Number(a.price)||0)-(Number(b.price)||0):sort==='Price: High to Low'?(Number(b.price)||0)-(Number(a.price)||0):0),[catalog,activeCollection,search,sort,lang]);
 const count=items.reduce((sum,p)=>sum+Math.max(0,Number(p.qty)||0),0),total=items.reduce((sum,p)=>sum+(Number(p.price)||0)*(Number(p.qty)||0),0);const splitVariantValues=value=>String(value||'').split(/[,;|]/).map(x=>x.trim()).filter(Boolean).map(x=>/^XI$/i.test(x)?'XL':x);const selectedVariantRow=activeVariants.find(v=>splitVariantValues(v.size).includes(selectedSize)&&splitVariantValues(v.color).includes(selectedColor));const chosenVariant=selectedVariantRow?{...selectedVariantRow,size:selectedSize,color:selectedColor,id:`${selectedVariantRow.id}:${selectedSize}:${selectedColor}`} : null;const sizeRank=['XS','S','M','L','XL','XXL','XXXL'];const sizeOptions=[...new Set(activeVariants.flatMap(v=>splitVariantValues(v.size)))].sort((a,b)=>{const ai=sizeRank.indexOf(String(a).toUpperCase()),bi=sizeRank.indexOf(String(b).toUpperCase());return (ai<0?99:ai)-(bi<0?99:bi)||String(a).localeCompare(String(b));});const colorOptions=[...new Set(activeVariants.filter(v=>!selectedSize||splitVariantValues(v.size).includes(selectedSize)).flatMap(v=>splitVariantValues(v.color)))];
 function showNotice(message){setNotice(message);window.clearTimeout(noticeTimer.current);noticeTimer.current=window.setTimeout(()=>setNotice(''),2000)}
 function runAction(key,action){window.clearTimeout(actionTimer.current);setLoadingAction(key);try{action();}finally{actionTimer.current=window.setTimeout(()=>setLoadingAction(''),2000)}}
 function actionSpinner(key){return loadingAction===key?<span className="gmx-spinner" aria-label="Loading"/>:null;}
 function animateCartFlight(product,sourceElement){
  if(!sourceElement||typeof window==='undefined')return;
  const target=document.querySelector('.category-cart-button')||document.querySelector('.header-cart-button');
  if(!target)return;
  const from=sourceElement.getBoundingClientRect(),to=target.getBoundingClientRect();
  const id=++cartFlightSequence.current;
  const flight={id,image:product.variantImage||product.image||'',name:product.name||'Product',left:from.left+from.width/2-24,top:from.top+from.height/2-24,dx:(to.left+to.width/2)-(from.left+from.width/2),dy:(to.top+to.height/2)-(from.top+from.height/2),mx:((to.left+to.width/2)-(from.left+from.width/2))*.48,my:(((to.top+to.height/2)-(from.top+from.height/2))*.48)-34};
  setCartFlights(current=>[...current,flight]);
  const timer=window.setTimeout(()=>setCartFlights(current=>current.filter(item=>item.id!==id)),780);
  cartFlightTimers.current.push(timer);
 }
 function persistCart(v){const next=normalizeCartItems(v);try{localStorage.setItem('gmxCart',JSON.stringify(next));}catch(error){console.error('Cart could not be saved locally:',error);}setItems(next);window.dispatchEvent(new Event('gmx-cart-updated'));} function add(p,q=1,variant=null,sourceElement=null){animateCartFlight({...p,variantImage:variant?.image_url||p.variantImage},sourceElement);const key=String(variant?.id||'base'),amount=Math.max(1,Number(q)||1);let old=[];try{old=normalizeCartItems(JSON.parse(localStorage.getItem('gmxCart')||'[]'));}catch{old=normalizeCartItems(items);}const idx=old.findIndex(x=>String(x.id)===String(p.id)&&String(x.variantId||'base')===key);const next=idx>=0?old.map((x,i)=>i===idx?{...x,qty:(Number(x.qty)||1)+amount}:x):[...old,{...p,qty:amount,variantId:variant?.id||null,variantSize:variant?.size||'',variantColor:variant?.color||'',variantSku:variant?.sku||'',variantStock:variant?.stock??null,variantImage:variant?.image_url||''}];try{localStorage.setItem('gmxCart',JSON.stringify(next));}catch(error){console.error('Cart could not be saved locally:',error);}setItems(next);window.dispatchEvent(new Event('gmx-cart-updated'));showNotice(`${p.name} added to your bag`)}
 function toggleWish(p){const productId=String(p.id);const alreadySaved=wish.some(id=>String(id)===productId);const next=alreadySaved?wish.filter(id=>String(id)!==productId):[...wish,p.id];setWish(next);try{localStorage.setItem('gmxWish',JSON.stringify(next));}catch(error){console.error('Wishlist could not be saved locally:',error);}showNotice(alreadySaved?'Removed from wishlist':'Added to wishlist')}
 async function openProduct(p){const path=productPath(p);if(window.location.pathname!==path)window.history.pushState({gmxProductId:p.id},'',path);setActive(localizedProduct(p,lang));setPage('product');window.scrollTo({top:0,behavior:'instant'});setActiveImageIndex(0);setQty(1);setActiveVariants([]);setSelectedSize('');setSelectedColor('');if(needsVariants(p)){setVariantLoading(true);const {data,error}=await supabase.from('product_variants').select('*').eq('product_id',p.id).eq('active',true).order('size');if(!error&&Array.isArray(data)){setActiveVariants(data);if(data.length){setSelectedSize(String(data[0].size||'').split(/[,;|]/).map(x=>x.trim()).filter(Boolean).map(x=>/^XI$/i.test(x)?'XL':x)[0]||'');setSelectedColor(String(data[0].color||'').split(/[,;|]/).map(x=>x.trim()).filter(Boolean)[0]||'');}}else if(error){console.error('Variant load failed:',error.message);setNotice('Size & Colour options could not be loaded.');}setVariantLoading(false);}}
 useEffect(()=>{const handlePop=()=>{const path=decodeURIComponent(window.location.pathname);if(path.startsWith('/products/')){const slug=path.split('/').filter(Boolean).pop();const match=catalog.find(p=>productSlug(p)===slug);if(match){setActive(localizedProduct(match,lang));setPage('product');setActiveImageIndex(0);}else{setActive(null);setPage('home');}}else{setActive(null);if(page==='product')setPage('home');}};window.addEventListener('popstate',handlePop);return()=>window.removeEventListener('popstate',handlePop);},[catalog,lang,page]);
 useEffect(()=>{if(catalogLoading)return;const path=decodeURIComponent(window.location.pathname);if(!path.startsWith('/products/'))return;const slug=path.split('/').filter(Boolean).pop();const match=catalog.find(p=>productSlug(p)===slug);if(match&&String(active?.id)!==String(match.id)){setActive(localizedProduct(match,lang));setPage('product');setActiveImageIndex(0);setQty(1);}},[catalog,catalogLoading]);
 const activeImages=active?[...new Set([...(Array.isArray(active.images)?active.images:[]),active.image].filter(x=>typeof x==='string'&&x.trim()))]:[];
 const wa='https://wa.me/525650129293';
 function openCategory(category){categoryReturnRef.current={page,cat,scrollY:window.scrollY||0};setCat(category);setPage('shop');window.scrollTo({top:0,behavior:'smooth'});}
 function openAllCollections(){categoryReturnRef.current={page,cat,scrollY:window.scrollY||0};setCat('All Collections');setPage('shop');setMobile(false);window.scrollTo({top:0,behavior:'smooth'});}
 function returnFromCategory(){const previous=categoryReturnRef.current||{page:'home',cat:'All Collections',scrollY:0};skipNextScrollRef.current=true;setCartOpen(false);setCat(previous.cat||'All Collections');setPage(previous.page||'home');window.setTimeout(()=>window.scrollTo({top:previous.scrollY||0,behavior:'auto'}),60);}
 const cards=(list,resolveImage=false)=> <div className="product-grid">{list.map(p=><article className="product-card" key={p.id} style={{display:"flex",flexDirection:"column",height:"100%"}}><button className={'wish '+(wish.includes(p.id)?'selected':'')} onClick={()=>toggleWish(p)} aria-label="Wishlist"><Heart size={19} fill={wish.includes(p.id)?'currentColor':'none'}/></button><button className="photo" onClick={()=>openProduct(p)}><img src={resolveImage?(productImageCandidates(p)[0]||p.image):p.image} alt={p.name} onError={resolveImage?(e)=>{const candidates=productImageCandidates(p);const current=Number(e.currentTarget.dataset.imageFallbackIndex||0);const next=current+1;if(next<candidates.length){e.currentTarget.dataset.imageFallbackIndex=String(next);e.currentTarget.src=candidates[next];}}:undefined}/><span className="quick">QUICK VIEW</span></button><div className="p-info" style={{display:"flex",flexDirection:"column",flex:"1 1 auto"}}><small>{p.category}</small><button className="p-name" onClick={()=>openProduct(p)}>{p.name}</button><div className="rating"><Star size={13} fill="currentColor"/> {p.rating} <span>({p.reviews} reviews)</span></div><strong>{money(p.price,country)}</strong><div className="card-actions"><button className="outline gmx-animated" disabled={loadingAction==='add-'+p.id} onClick={e=>runAction('add-'+p.id,()=>add(p,1,null,e.currentTarget))}>{actionSpinner('add-'+p.id)}<span>ADD TO CART</span></button><button className="solid gmx-animated" disabled={loadingAction==='buy-'+p.id} onClick={e=>runAction('buy-'+p.id,()=>{add(p,1,null,e.currentTarget);setCartOpen(true)})}>{actionSpinner('buy-'+p.id)}<span>BUY NOW</span></button></div></div></article>)}</div>;
 const activeLanguageMeta=LANGUAGE_OPTIONS.find(option=>option.value===lang)||LANGUAGE_OPTIONS[0];
 return <div lang={activeLanguageMeta.code} dir={activeLanguageMeta.dir}>
 <style>{`
.gmx-logo-intro{position:fixed;inset:0;z-index:30000;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 44%,#fff 0%,#fffefa 62%,#f7f2e8 100%);animation:gmxIntroBackdrop 2.3s ease both;pointer-events:all}
.gmx-logo-intro::before{content:'';position:absolute;width:min(72vw,360px);aspect-ratio:1;border:1px solid rgba(181,145,70,.24);border-radius:50%;box-shadow:0 0 0 12px rgba(181,145,70,.035),inset 0 0 26px rgba(181,145,70,.045);animation:gmxIntroHalo 1.9s cubic-bezier(.2,.7,.25,1) both}
.gmx-logo-intro img{position:relative;z-index:1;display:block;width:min(46vw,250px);max-width:72vw;height:auto;object-fit:contain;filter:drop-shadow(0 10px 24px rgba(18,35,56,.09));animation:gmxIntroLogo 2.15s cubic-bezier(.2,.74,.25,1) both}
@keyframes gmxIntroLogo{0%{opacity:0;transform:translateY(16px) scale(.84);filter:blur(5px) drop-shadow(0 10px 24px rgba(18,35,56,.05))}20%{opacity:1;transform:translateY(0) scale(1);filter:blur(0) drop-shadow(0 10px 24px rgba(18,35,56,.09))}72%{opacity:1;transform:translateY(0) scale(1.015)}100%{opacity:0;transform:translateY(-5px) scale(1.045)}}
@keyframes gmxIntroHalo{0%{opacity:0;transform:scale(.72)}35%{opacity:1}100%{opacity:0;transform:scale(1.12)}}
@keyframes gmxIntroBackdrop{0%,78%{opacity:1}100%{opacity:0;visibility:hidden}}
@media(prefers-reduced-motion:reduce){.gmx-logo-intro,.gmx-logo-intro img,.gmx-logo-intro::before{animation-duration:.01ms!important;animation-iteration-count:1!important}}
.category-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:18px 14px!important;align-items:stretch!important}
.category-tile{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-start!important;gap:12px!important;min-width:0!important;overflow:visible!important}
.category-tile .gmx-category-name{position:static!important;display:flex!important;align-items:center!important;justify-content:center!important;flex:0 0 auto!important;width:100%!important;min-height:82px!important;height:auto!important;padding:10px 8px!important;box-sizing:border-box!important;border:1px solid #d99ab5!important;border-radius:12px!important;background:linear-gradient(135deg,#fff7fa 0%,#f3d5e4 100%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.98),0 4px 12px rgba(116,19,63,.16)!important;color:#74133f!important;font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif!important;font-size:13px!important;font-weight:900!important;line-height:1.25!important;letter-spacing:.1px!important;text-align:center!important;white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important;text-shadow:none!important}
.category-tile img{width:clamp(112px,15vw,164px)!important;height:clamp(112px,15vw,164px)!important;max-width:100%!important;object-fit:cover!important;border-radius:50%!important}
.category-tile small{position:static!important;display:block!important;flex:0 0 auto!important;width:100%!important;text-align:center!important;white-space:normal!important;line-height:1.3!important;margin-top:0!important}
/* Keep every Shop Categories label visually identical on mobile and desktop. */
.shop-page .shop-layout>aside>button{font-family:Arial,'Segoe UI',sans-serif!important;font-size:clamp(11px, .9vw, 13px)!important;font-weight:700!important;line-height:1.2!important;letter-spacing:0!important;word-spacing:normal!important;text-transform:none!important;white-space:nowrap!important;padding:10px 5px!important;min-height:42px!important;box-sizing:border-box!important;overflow:visible!important}
.shop-page .shop-layout>aside>button.chosen{font-size:14px!important;font-weight:600!important}
@media(min-width:760px){.category-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:24px 18px!important}.category-tile .gmx-category-name{min-height:76px!important;font-size:15px!important}}

/* Address forms: readable labels and large touch targets in checkout and account. */
.address-editor-form,.checkout-guest-address{width:100%;min-width:0;box-sizing:border-box}
.address-editor-form>label,.address-editor-form .form-grid>label,
.checkout-guest-address>label{display:flex;flex-direction:column;align-items:stretch;gap:9px;font-size:20px;font-weight:800;line-height:1.35;letter-spacing:.45px;color:#74133f;min-width:0}
.address-editor-form input:not([type="checkbox"]),.address-editor-form select,
.checkout-guest-address input:not([type="checkbox"]),.checkout-guest-address select{display:block;width:100%;min-width:0;max-width:100%;height:64px;box-sizing:border-box;padding:15px 16px;margin-top:0;border:1px solid #d8d2d5;border-radius:10px;background:#fff;color:#24212a;font:600 19px/1.35 Arial,sans-serif}
.address-editor-form select,.checkout-guest-address select{cursor:pointer;appearance:auto;-webkit-appearance:menulist}
.address-editor-form input:focus,.address-editor-form select:focus,
.checkout-guest-address input:focus,.checkout-guest-address select:focus{outline:2px solid #e72d69;outline-offset:1px;border-color:#e72d69}
.checkout-guest-address{display:grid;gap:19px}
.checkout-guest-address datalist{font-size:18px}
@media(max-width:1100px){
 .shop-page .shop-layout{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:22px!important;width:100%!important;max-width:100%!important}
 .shop-page .shop-layout>aside{width:100%!important;min-width:0!important;box-sizing:border-box!important}
 .shop-page .shop-layout>aside button{max-width:100%!important}
 .shop-page .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;min-width:0!important}
 .shop-page .product-card{min-width:0!important;max-width:100%!important}
 .shop-page{min-width:0!important;overflow-x:hidden!important}
}
@media(max-width:600px){
 .address-editor-form>label,.address-editor-form .form-grid>label,
 .checkout-guest-address>label{font-size:20px!important;gap:9px!important}
 .address-editor-form input:not([type="checkbox"]),.address-editor-form select,
 .checkout-guest-address input:not([type="checkbox"]),.checkout-guest-address select{height:66px!important;font-size:19px!important;padding:15px 16px!important}
 .shop-page .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}
}
.category-stickybar{position:sticky;top:0;z-index:1200;display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;box-sizing:border-box;padding:10px clamp(14px,3vw,28px);margin:0 0 14px;background:rgba(255,255,255,.97);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid rgba(116,19,63,.16);box-shadow:0 6px 18px rgba(35,25,12,.10)}
.category-stickybar button{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:40px;padding:8px 13px;border:1px solid #d99ab5;border-radius:999px;background:#fff;color:#74133f;font:700 14px/1.1 Arial,sans-serif;cursor:pointer;white-space:nowrap}
.category-stickybar .category-sticky-title{flex:1;min-width:0;text-align:center;color:#243047;font:700 clamp(12px,1.5vw,16px)/1.2 Arial,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
@media(max-width:600px){.category-stickybar{padding:8px 10px;gap:7px}.category-stickybar button{min-height:38px;padding:7px 10px;font-size:12px}.shop-page .shop-layout>aside>button{font-size:clamp(10.5px,3.2vw,12px)!important;padding:10px 4px!important}.shop-page .shop-layout>aside{overflow:visible!important}}

/* Locked-site refinement: keep the header and category controls in separate sticky rows. */
header{position:sticky!important;top:0!important;z-index:1201!important;background:#fff}
.category-stickybar{top:118px;z-index:1200;isolation:isolate}
/* Two products per row on phones, with compact readable cards. */
@media(max-width:600px){
 .shop-page .product-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:14px 10px!important}
 .shop-page .product-card{min-width:0!important;width:100%!important;overflow:hidden!important;border-radius:12px!important}
 .shop-page .product-card .photo{width:100%!important;aspect-ratio:1/1!important;overflow:hidden!important}
 .shop-page .product-card .photo img{width:100%!important;height:100%!important;object-fit:cover!important}
 .shop-page .product-card .p-info{padding:9px!important;min-width:0!important}
 .shop-page .shop-page .product-card .p-name{font-size:14px!important;line-height:1.28!important;min-height:3.9em!important;max-height:3.9em!important;overflow:hidden!important}
 .shop-page .product-card .rating{font-size:11px!important;gap:3px!important}
 .shop-page .product-card .p-info>strong{font-size:15px!important}
 .shop-page .shop-page .product-card .card-actions{gap:6px!important}
 .shop-page .shop-page .product-card .card-actions button{font-size:10px!important;min-height:36px!important;padding:7px 4px!important}
 .category-stickybar{top:176px;z-index:1200;padding:7px 9px!important;gap:6px!important}
 .category-stickybar button{min-height:34px!important;padding:6px 9px!important;font-size:11px!important}
}
.gmx-animated{position:relative!important;overflow:hidden!important;isolation:isolate;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:7px!important;transition:transform .16s ease,box-shadow .16s ease,filter .16s ease!important}
.gmx-animated:active{transform:scale(.96)!important;filter:brightness(.96)!important}
.gmx-animated::after{content:"";position:absolute;left:50%;top:50%;width:12px;height:12px;border-radius:50%;background:rgba(255,255,255,.55);transform:translate(-50%,-50%) scale(0);opacity:0;pointer-events:none}
.gmx-animated:active::after{animation:gmxButtonBubble .55s ease-out}
@keyframes gmxButtonBubble{0%{transform:translate(-50%,-50%) scale(0);opacity:.8}100%{transform:translate(-50%,-50%) scale(18);opacity:0}}
.gmx-spinner{display:inline-block;width:14px;height:14px;flex:0 0 14px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:gmxSpin .65s linear infinite;vertical-align:middle}
@keyframes gmxSpin{to{transform:rotate(360deg)}}
.gmx-animated:disabled{opacity:.82;cursor:wait}
/* Category view: focused catalogue page with no home header and a persistent back strip. */
.category-page-enter{animation:gmxCategorySlideDown .38s cubic-bezier(.2,.75,.25,1) both}
@keyframes gmxCategorySlideDown{from{opacity:0;transform:translateY(-22px)}to{opacity:1;transform:translateY(0)}}
.category-stickybar{position:sticky!important;top:0!important;z-index:1205!important;min-height:48px!important;margin:0!important;padding:7px 14px!important;justify-content:flex-start!important}
.category-stickybar .category-sticky-title{padding-right:52px}
.category-page-enter .crumb,.category-page-enter>.section-head,.category-page-enter .shop-layout>aside{display:none!important}
.category-page-enter{padding-top:14px!important}
.category-page-enter .shop-layout{display:block!important}
.category-page-enter .shop-layout>div{width:100%!important;min-width:0!important}
.category-page-enter .product-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:18px 12px!important}
.category-page-enter .product-card{min-width:0!important;overflow:hidden!important}
.category-page-enter .product-card .photo{width:100%!important;height:auto!important;aspect-ratio:1/1!important;overflow:hidden!important;background:#fff!important}
.category-page-enter .product-card .photo img{width:100%!important;height:100%!important;object-fit:contain!important;object-position:center!important;background:#fff!important}
.category-page-enter .card-actions{gap:6px!important}
.category-page-enter .card-actions button{min-width:0!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;font-size:clamp(8px,2.5vw,10px)!important;line-height:1.15!important;padding:8px 3px!important}
@media(max-width:600px){.category-page-enter{padding:10px 3.5% 40px!important}.category-page-enter .product-grid{gap:14px 9px!important}.category-page-enter .product-card .p-info{padding:8px 5px!important}.category-page-enter .shop-page .product-card .p-name{font-size:clamp(14px,3.8vw,17px)!important;line-height:1.22!important;min-height:3.7em!important;max-height:3.7em!important;overflow:hidden!important}.category-page-enter .product-card .photo{aspect-ratio:1/1!important}.category-stickybar .category-sticky-title{padding-right:0}}

/* All Collections navigation and homepage collection CTA only. */
.collection-navigation{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin:0 0 22px}
.collection-back-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;padding:9px 16px;border:1px solid #ead6de;border-radius:999px;background:#fff;color:#74133f;font:700 13px/1.2 Arial,'Segoe UI',sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(116,19,63,.07);transition:transform .18s ease,box-shadow .18s ease,background .18s ease}
.collection-back-button:hover{background:#fff4f7;box-shadow:0 7px 18px rgba(116,19,63,.12);transform:translateY(-1px)}
.collection-back-button span{font-size:18px;line-height:1}
.collection-navigation .crumb{display:flex;align-items:center;gap:8px;margin:0;color:#9a8f96;font-size:12px;letter-spacing:.12em}
.collection-navigation .crumb button{padding:3px 0;border:0;background:transparent;color:#74133f;font:inherit;letter-spacing:inherit;cursor:pointer}
.collection-navigation .crumb button:hover{text-decoration:underline;text-underline-offset:3px}
.view-all-collections-btn{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:46px;padding:12px 20px;border:1px solid #74133f;border-radius:999px;background:linear-gradient(135deg,#74133f 0%,#a72b5d 100%);color:#fff;font:800 11px/1.2 Arial,'Segoe UI',sans-serif;letter-spacing:.12em;white-space:nowrap;cursor:pointer;box-shadow:0 8px 20px rgba(116,19,63,.18);transition:transform .18s ease,box-shadow .18s ease,filter .18s ease}
.view-all-collections-btn:hover{transform:translateY(-2px);box-shadow:0 12px 25px rgba(116,19,63,.24);filter:saturate(1.08)}
.view-all-collections-btn:active{transform:translateY(0) scale(.98)}
.view-all-collections-btn:focus-visible,.collection-back-button:focus-visible,.collection-navigation .crumb button:focus-visible{outline:3px solid rgba(217,154,181,.65);outline-offset:3px}
@media(max-width:600px){.collection-navigation{align-items:flex-start;flex-direction:column;gap:10px;margin-bottom:18px}.collection-navigation .crumb{font-size:10px;gap:6px}.collection-back-button{min-height:38px;padding:8px 13px}.view-all-collections-btn{min-height:42px;padding:10px 14px;font-size:10px;gap:8px}}

/* Requested focused polish: responsive product cards, legible action labels and visible cart count. */
.header-cart-button i{display:inline-flex!important;align-items:center!important;justify-content:center!important;min-width:19px!important;height:19px!important;padding:0 4px!important;border-radius:999px!important;background:#74133f!important;color:#fff!important;font:700 11px/1 Arial,sans-serif!important;font-style:normal!important}
.gmx-cart-count-pop{animation:gmxCartCountPop .28s cubic-bezier(.2,.8,.2,1) both!important;transform-origin:center!important}
@keyframes gmxCartCountPop{0%{transform:scale(.65);opacity:.55}65%{transform:scale(1.22);opacity:1}100%{transform:scale(1)}}
.shop-page .product-card{min-width:0!important;transition:transform .2s ease,box-shadow .2s ease!important}
.shop-page .product-card .p-name{display:-webkit-box!important;width:100%!important;min-height:2.55em!important;max-height:2.55em!important;margin:6px 0 8px!important;padding:0!important;overflow:hidden!important;-webkit-box-orient:vertical!important;-webkit-line-clamp:2!important;font:600 15px/1.28 Arial,'Segoe UI',sans-serif!important;letter-spacing:0!important;text-align:left!important;text-transform:none!important;color:#24212a!important}
.shop-page .product-card .card-actions{display:flex!important;align-items:stretch!important;gap:8px!important;margin-top:auto!important;width:100%!important}
.shop-page .product-card .card-actions button{display:inline-flex!important;flex:1 1 0!important;min-width:0!important;min-height:40px!important;align-items:center!important;justify-content:center!important;gap:5px!important;padding:8px 7px!important;border-radius:8px!important;font:700 11px/1.15 Arial,'Segoe UI',sans-serif!important;white-space:normal!important;text-align:center!important;overflow-wrap:normal!important;word-break:normal!important;transition:transform .18s ease,background-color .18s ease,box-shadow .18s ease!important}
.shop-page .product-card .card-actions button span{display:inline!important;min-width:0!important}
.shop-page .product-card .card-actions button:active{transform:scale(.97)!important}
.gmx-animated:focus-visible,.category-stickybar button:focus-visible{outline:3px solid rgba(217,154,181,.65)!important;outline-offset:2px!important}
.category-cart-button{margin-left:auto!important;flex:0 0 auto!important}
.category-cart-button b{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:#74133f;color:#fff;font-size:11px}
/* Cart layout fixes: keep the first item visible and show complete product photos. */
.overlay{position:fixed!important;inset:0!important;z-index:5000!important}
.cart-drawer{position:relative!important;z-index:5001!important}
.drawer-head h2{display:flex!important;align-items:center!important;gap:7px!important;margin:0!important;min-width:0!important}
.cart-title-back{display:inline-flex!important;align-items:center!important;justify-content:center!important;flex:0 0 28px!important;width:28px!important;height:28px!important;padding:0!important;border:1px solid #e7cbd5!important;border-radius:50%!important;background:#fff!important;color:#74133f!important;font:700 17px/1 Arial,sans-serif!important;cursor:pointer!important}
.drawer-head h2 small{font-size:.58em!important;font-weight:400!important;color:#888!important}
.cart-drawer{display:flex!important;flex-direction:column!important;max-height:100dvh!important;overflow-y:auto!important;overscroll-behavior:contain!important;padding-top:env(safe-area-inset-top,0px)!important;box-sizing:border-box!important}
.drawer-head{position:sticky!important;top:0!important;z-index:5!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;background:#fff!important;padding:14px 16px!important;border-bottom:1px solid #f0e5e9!important}
.cart-line{display:grid!important;grid-template-columns:minmax(104px,34%) minmax(0,1fr)!important;align-items:center!important;gap:14px!important;padding:16px!important;min-height:150px!important;box-sizing:border-box!important;border-bottom:1px solid #eee!important}
.cart-line>img{display:block!important;width:100%!important;height:132px!important;max-height:132px!important;object-fit:contain!important;object-position:center!important;background:#fff!important;border-radius:8px!important}
.cart-line>div{min-width:0!important;overflow-wrap:anywhere!important}
.cart-line>div>b{display:block!important;line-height:1.3!important}
.cart-back-button{display:inline-flex!important;align-items:center!important;gap:6px!important;border:1px solid #e7cbd5!important;border-radius:999px!important;background:#fff!important;color:#74133f!important;padding:8px 12px!important;font-weight:700!important;white-space:nowrap!important}
@media(max-width:600px){.cart-line{grid-template-columns:112px minmax(0,1fr)!important;gap:12px!important;padding:13px 12px!important;min-height:142px!important}.cart-line>img{height:122px!important;max-height:122px!important}.drawer-head{padding:12px!important}}

.toast{position:fixed!important;left:50%!important;top:50%!important;bottom:auto!important;z-index:20000!important;display:flex!important;align-items:center!important;gap:10px!important;width:max-content!important;max-width:min(92vw,440px)!important;padding:14px 19px!important;border:1px solid rgba(116,19,63,.16)!important;border-radius:14px!important;background:linear-gradient(135deg,#fff 0%,#fff0f5 100%)!important;color:#74133f!important;box-shadow:0 12px 34px rgba(116,19,63,.18)!important;font:600 14px/1.4 Arial,'Segoe UI',sans-serif!important;text-align:left!important;transform:translate(-50%,-50%)!important;animation:gmxToastIn .32s cubic-bezier(.2,.8,.2,1) both!important}
.toast:before{content:'✓';display:inline-flex;flex:0 0 24px;width:24px;height:24px;align-items:center;justify-content:center;border-radius:50%;background:#e9f7ef;color:#23834d;font-weight:900}
@keyframes gmxToastIn{from{opacity:0;transform:translate(-50%,-42%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.gmx-cart-flight{position:fixed!important;z-index:30000!important;left:0;top:0;width:48px;height:48px;display:flex;align-items:center;justify-content:center;border:2px solid #d9b66f;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#fff,#fff3df);box-shadow:0 8px 24px rgba(25,18,12,.24),0 0 0 5px rgba(217,182,111,.14);pointer-events:none;animation:gmxCartFly .76s cubic-bezier(.18,.72,.28,1) forwards;will-change:transform,opacity}
.gmx-cart-flight img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.gmx-cart-flight:after{content:'';position:absolute;inset:0;border:2px solid rgba(255,255,255,.8);border-radius:50%;pointer-events:none}
@keyframes gmxCartFly{0%{transform:translate3d(0,0,0) scale(1) rotate(0);opacity:1}45%{transform:translate3d(var(--mid-x),var(--mid-y),0) scale(1.12) rotate(12deg);opacity:1}82%{transform:translate3d(var(--fly-x),var(--fly-y),0) scale(.55) rotate(300deg);opacity:1}100%{transform:translate3d(var(--fly-x),var(--fly-y),0) scale(.12) rotate(360deg);opacity:.15}}
@media(prefers-reduced-motion:reduce){.gmx-cart-flight{animation-duration:.01ms!important}}
@media(min-width:1101px){.category-page-enter .product-grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:24px 18px!important}.category-page-enter .shop-page .product-card .p-name{font-size:15px!important}.category-page-enter .product-card .photo{aspect-ratio:1/1!important}}
@media(min-width:760px) and (max-width:1100px){.category-page-enter .product-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:20px 14px!important}}
@media(max-width:600px){.category-page-enter .product-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.category-page-enter .shop-page .product-card .p-name{font-size:13px!important;line-height:1.28!important;min-height:2.56em!important;max-height:2.56em!important}.category-page-enter .card-actions{flex-direction:column!important;gap:6px!important}.category-page-enter .card-actions button{width:100%!important;min-height:36px!important;font-size:11px!important;padding:7px 8px!important}.category-stickybar{gap:8px!important}.category-stickybar .category-sticky-title{padding-right:0!important}.toast{top:50%!important;bottom:auto!important;padding:12px 15px!important;font-size:13px!important}}

/* New Arrivals only: force a real image viewport (the shared .photo button was collapsing to 2px). */
.new-arrivals-section .product-card > button.photo {
  display: block !important;
  position: relative !important;
  flex: 0 0 auto !important;
  width: 100% !important;
  height: clamp(145px, 22vw, 260px) !important;
  min-height: 145px !important;
  max-height: 260px !important;
  aspect-ratio: 1 / 1 !important;
  box-sizing: border-box !important;
  padding: 0 !important;
  border: 0 !important;
  overflow: hidden !important;
  line-height: 0 !important;
  background: #fff !important;
}
.new-arrivals-section .product-card > button.photo > img {
  display: block !important;
  position: absolute !important;
  inset: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  object-fit: contain !important;
  object-position: center !important;
  background: #fff !important;
}
@media (max-width: 600px) {
  .new-arrivals-section .product-card > button.photo {
    height: 145px !important;
    min-height: 145px !important;
  }
}
/* New Arrivals only: equal-height cards keep both purchase buttons on one baseline. */
.new-arrivals-section .product-grid {
  align-items: stretch !important;
  grid-auto-rows: 1fr !important;
}
.new-arrivals-section .product-card {
  height: 100% !important;
  min-height: 0 !important;
  align-self: stretch !important;
}
.new-arrivals-section .product-card > .p-info {
  display: flex !important;
  flex: 1 1 auto !important;
  min-height: 0 !important;
}
.new-arrivals-section .product-card > .p-info > small {
  display: block !important;
  min-height: 2.4em !important;
  line-height: 1.2 !important;
}
.new-arrivals-section .product-card > .p-info > .p-name {
  min-height: 2.56em !important;
  max-height: 2.56em !important;
  overflow: hidden !important;
}
.new-arrivals-section .product-card > .p-info > .rating {
  min-height: 20px !important;
}
.new-arrivals-section .product-card > .p-info > .card-actions {
  margin-top: auto !important;
  padding-top: 12px !important;
}
.gmx-wish-count-pop {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  transform-origin: center !important;
  animation: gmxWishCountPop .28s cubic-bezier(.2,.8,.2,1) both !important;
}
@keyframes gmxWishCountPop {
  0% { transform: scale(.65); opacity: .55; }
  65% { transform: scale(1.18); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .gmx-wish-count-pop { animation-duration: .01ms !important; }
}

`}</style>
 {showLogoIntro&&<div className="gmx-logo-intro" role="status" aria-label="GMX INDU ROPA TRADING"><img src={gmxIntroLogo} alt="GMX INDU ROPA TRADING"/></div>}
 {!isCategoryView && <header><div className="head-top"><button className="hamb" aria-label="Open menu" onClick={()=>setMobile(true)} style={{display:'inline-flex',alignItems:'center',justifyContent:'center',flex:'0 0 44px',width:44,height:44,cursor:'pointer'}}><Menu/></button><button className="brand" onClick={()=>{setPage('home');setCat('All Collections')}} style={{display:"flex",alignItems:"center",justifyContent:"center",flex:"0 0 auto",width:"clamp(92px, 10vw, 132px)",height:"88px",padding:0,border:0,background:"transparent"}}><img className="brand-logo" src={gmxHeaderLogo} alt="GMX INDU ROPA TRADING" style={{display:"block",width:"100%",height:"86px",maxWidth:"100%",objectFit:"contain"}}/></button><div className="search"><Search size={19}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage('shop')}} placeholder="Search fashion, jewellery, spiritual essentials..."/><button onClick={()=>setPage('shop')}>SEARCH</button></div><div className="head-tools"><select value={country} onChange={e=>{setCountryManuallySelected(true);setCountry(e.target.value)}} aria-label="Currency">{countries.map(c=><option value={c[1]}>{c[0]} · {c[1]}</option>)}</select><select value={lang} onChange={e=>{setLang(e.target.value);try{localStorage.setItem('gmxLanguageManual','1');}catch{}}} aria-label="Language">{LANGUAGE_OPTIONS.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select><button onClick={()=>setPage('account')}><User/><span>Account</span></button><button onClick={()=>setPage('wishlist')}><Heart/><span>Wishlist</span><i key={wish.join('|')} aria-live="polite" className="gmx-wish-count-pop">{wish.length}</i></button><button className="header-cart-button" onClick={()=>setCartOpen(true)}><ShoppingBag/><span>Bag</span><i key={count} aria-live="polite" className="gmx-cart-count-pop">{count}</i></button></div></div>
 </header>}
 {mobile&&<div onClick={()=>setMobile(false)} style={{position:'fixed',inset:0,zIndex:10000,background:'rgba(13,18,28,.62)',backdropFilter:'blur(5px)',display:'flex',justifyContent:'flex-start'}}>
  <aside onClick={e=>e.stopPropagation()} style={{width:'min(440px,92vw)',maxWidth:'100%',height:'100%',overflowY:'auto',background:'linear-gradient(160deg,#fff 0%,#fff7f9 100%)',boxShadow:'18px 0 60px rgba(0,0,0,.24)',padding:'22px 22px 28px',boxSizing:'border-box',borderRight:'1px solid #f7c6d3',animation:'gmxDrawerIn .28s ease-out'}}>
   <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,paddingBottom:18,borderBottom:'1px solid #f4d5de'}}>
    <div style={{display:'flex',alignItems:'center',gap:13,minWidth:0}}>
     <img src={gmxHeaderLogo} alt="GMX INDU ROPA TRADING" style={{width:104,height:88,objectFit:"contain",borderRadius:8,background:"#fff"}}/>
     <div><div style={{fontSize:13,letterSpacing:1.8,color:'#ff1d58',fontWeight:900}}>GMX INDU ROPA TRADING</div><div style={{fontFamily:'Georgia,serif',fontSize:22,color:'#14213d',marginTop:5}}>Explore the World</div></div>
    </div>
    <button aria-label="Close menu" onClick={()=>setMobile(false)} style={{flex:'0 0 42px',width:42,height:42,borderRadius:50,border:'1px solid #ffb6c8',background:'#fff',color:'#ff1d58',fontSize:24,cursor:'pointer'}}>×</button>
   </div>
   <div style={{margin:'22px 0 12px',fontSize:12,fontWeight:900,letterSpacing:1.8,color:'#ff1d58'}}>SHOP BY CATEGORY</div>
   <button onClick={openAllCollections} style={{display:'flex',width:'100%',padding:'15px 14px',border:0,borderRadius:10,background:'#ff1d58',color:'#fff',fontSize:16,fontWeight:800,textAlign:'left',marginBottom:8,cursor:'pointer'}}>All Collections</button>
   {cats.slice(1).map(c=><button key={c} onClick={()=>{openCategory(c);setMobile(false)}} style={{display:'block',width:'100%',padding:'13px 8px',border:0,borderBottom:'1px solid #f4dce3',background:'transparent',color:'#243047',fontSize:'clamp(11px, 3.2vw, 14px)',fontWeight:700,textAlign:'left',cursor:'pointer',letterSpacing:0,whiteSpace:'nowrap',lineHeight:1.25}}>{c}</button>)}
   <div style={{margin:'25px 0 12px',fontSize:12,fontWeight:900,letterSpacing:1.8,color:'#ff1d58'}}>YOUR GMX</div>
   {[['My Account','account'],['My Wishlist','wishlist'],['Shopping Bag','cart'],['My Orders','orders'],['Wholesale Enquiries','wholesale'],['Contact Us','contact']].map(([label,target])=><button key={target} onClick={()=>{if(target==='cart')setCartOpen(true);else setPage(target);setMobile(false)}} style={{display:'flex',alignItems:'center',width:'100%',padding:'14px 12px',border:0,borderBottom:'1px solid #f4dce3',background:'transparent',color:'#243047',fontSize:16,fontWeight:700,textAlign:'left',cursor:'pointer'}}>{label}</button>)}
   <div style={{marginTop:24,padding:17,borderRadius:12,background:'linear-gradient(120deg,#ff1d58,#d91650)',color:'#fff'}}>
    <div style={{fontSize:12,letterSpacing:1.5,fontWeight:900}}>GMX INDU ROPA TRADING</div>
    <div style={{fontSize:12,letterSpacing:1.2,fontWeight:800,marginTop:9}}>CONTACT PHONE NO.</div>
    <a href="tel:+525650129293" style={{display:'inline-block',marginTop:5,color:'#fff',fontSize:19,fontWeight:900,textDecoration:'none'}}>+525650129293</a>
   </div>
  </aside>
  <style>{'@keyframes gmxDrawerIn{from{transform:translateX(-100%);opacity:.7}to{transform:translateX(0);opacity:1}}'}</style>
 </div>}

 {page==='home'&&<><section className="gmx-hero-slider" aria-label="GMX featured collections">
  {(()=>{const slides=[
    {image:'/GMX_banner_1_clean_16x5.png',eyebrow:'A WORLD OF INDIAN CRAFT & CULTURE',title:'Heritage, beautifully reimagined.',copy:'Discover the artistry of India through timeless fashion and meaningful traditions.',position:'left'},
    {image:'/GMX_banner_2_clean_16x5.png',eyebrow:'AUTHENTIC INDIAN FASHION',title:'A world of Indian elegance.',copy:'Thoughtfully curated Indian fashion for customers around the world.',position:'center'},
    {image:'/GMX_banner_3_clean_16x5.png',eyebrow:'CELEBRATING PUNJABI CULTURE',title:'Tradition in every detail.',copy:'Inspired by Punjabi heritage, craftsmanship and celebration.',position:'right'},
    {image:'/GMX_banner_4_clean_16x5.png',eyebrow:'INDIA CONNECTED TO THE WORLD',title:'Indian artistry. Global reach.',copy:'Discover apparel, jewellery, spiritual essentials and handicrafts.',position:'mid'}
   ];const loopSlides=[slides[3],...slides,slides[0]];return <div className="gmx-hero-track" onTransitionEnd={handleHeroTransitionEnd} style={{transform:`translate3d(-${heroSlide*100}%,0,0)`,transition:heroTransition?'transform .68s cubic-bezier(.22,.72,.22,1)':'none'}}>
   {loopSlides.map((slide,index)=><article className="gmx-hero-slide" key={`${slide.image}-${index}`} aria-hidden={index!==heroSlide}>
    <img className="gmx-hero-background" src={slide.image} alt="" fetchPriority={index===1?'high':'auto'} draggable="false"/>
    <div className={`gmx-hero-overlay-copy gmx-copy-${slide.position}`}>
     <div className="gmx-hero-eyebrow">{translateUiText(slide.eyebrow,lang)}</div>
     <h1>{translateUiText(slide.title,lang)}</h1>
     <p>{translateUiText(slide.copy,lang)}</p>
    </div>
   </article>)}
  </div>})()}
  <button type="button" className="gmx-hero-arrow gmx-hero-prev" aria-label="Previous banner" onClick={()=>{setHeroTransition(true);setHeroSlide(current=>current-1);}}>‹</button>
  <button type="button" className="gmx-hero-arrow gmx-hero-next" aria-label="Next banner" onClick={()=>{setHeroTransition(true);setHeroSlide(current=>current+1);}}>›</button>
  <div className="gmx-hero-dots" aria-label="Choose banner">{[0,1,2,3].map(index=><button key={index} type="button" className={((heroSlide-1+4)%4)===index?'active':''} aria-label={`Go to banner ${index+1}`} aria-current={((heroSlide-1+4)%4)===index?'true':undefined} onClick={()=>{setHeroTransition(true);setHeroSlide(index+1);}}/>)}</div>
 </section>
 <style>{`
 .gmx-hero-slider{position:relative;width:100%;height:auto;aspect-ratio:16/5;min-height:0;overflow:hidden;background:#fff7f0;border-bottom:1px solid #f1dce4;isolation:isolate}
 .gmx-hero-track{display:flex;width:100%;height:100%;will-change:transform;backface-visibility:hidden;transform-style:preserve-3d}
 .gmx-hero-slide{position:relative;flex:0 0 100%;width:100%;height:100%;overflow:hidden;aspect-ratio:16/5}
 .gmx-hero-background{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center;display:block;user-select:none}
 .gmx-hero-slide:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,250,246,.08),rgba(255,250,246,0) 72%);pointer-events:none}
 .gmx-hero-overlay-copy{position:absolute;z-index:2;top:50%;transform:translateY(-50%);width:34%;max-height:78%;overflow:hidden;box-sizing:border-box;color:#d81b60;text-align:left;overflow-wrap:break-word;text-shadow:0 1px 0 rgba(255,255,255,.7)}
 .gmx-copy-left{left:6.5%;width:39%}
 .gmx-copy-center{left:36%;width:30%;text-align:center}
 .gmx-copy-right{left:59%;width:34%;text-align:left}
 .gmx-copy-mid{left:44%;top:39%;width:23%;text-align:center}
 .gmx-hero-eyebrow{font-size:clamp(7px,.68vw,11px);letter-spacing:.12em;text-transform:uppercase;color:#c2185b;font-weight:800;margin:0 0 7px;line-height:1.2;overflow-wrap:break-word}
 .gmx-hero-overlay-copy h1{font-family:Georgia,'Times New Roman',serif;font-size:clamp(15px,2.25vw,36px);line-height:1.06;letter-spacing:-.025em;color:#d81b60;margin:0 0 6px;font-weight:700;overflow-wrap:break-word;word-break:normal;hyphens:auto}
 .gmx-hero-overlay-copy p{font-size:clamp(8px,.82vw,13px);line-height:1.35;color:#a91b50;max-width:100%;margin:0;overflow-wrap:break-word}
 .gmx-hero-arrow{position:absolute;z-index:4;top:50%;transform:translateY(-50%);width:36px;height:36px;border:1px solid rgba(216,27,96,.24);border-radius:50%;background:rgba(255,255,255,.88);color:#c2185b;font-size:27px;line-height:1;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 12px rgba(75,24,45,.10)}
 .gmx-hero-prev{left:12px}.gmx-hero-next{right:12px}
 .gmx-hero-dots{position:absolute;z-index:4;left:50%;bottom:8px;transform:translateX(-50%);display:flex;align-items:center;gap:7px}
 .gmx-hero-dots button{width:7px;height:7px;padding:0;border:1px solid #d81b60;border-radius:50%;background:rgba(255,255,255,.82);cursor:pointer}
 .gmx-hero-dots button.active{width:20px;border-radius:8px;background:#d81b60}
 @media(max-width:760px){
  .gmx-hero-slider{height:auto;min-height:0;aspect-ratio:16/5}
  .gmx-hero-slide{aspect-ratio:16/5}
  .gmx-hero-background{object-fit:cover;object-position:center}
  .gmx-hero-overlay-copy{top:48%;max-height:76%;padding:0 2px;text-shadow:0 1px 2px rgba(255,255,255,.92)}
  .gmx-copy-left{left:6%;width:42%}
  .gmx-copy-center{left:35%;width:31%}
  .gmx-copy-right{left:57%;width:37%}
  .gmx-copy-mid{left:43%;top:39%;width:24%}
  .gmx-hero-eyebrow{font-size:clamp(5px,1.35vw,8px);letter-spacing:.07em;margin-bottom:3px;line-height:1.1}
  .gmx-hero-overlay-copy h1{font-size:clamp(9px,2.45vw,18px);line-height:1.04;margin:0 0 3px;letter-spacing:-.015em}
  .gmx-hero-overlay-copy p{font-size:clamp(6px,1.35vw,9px);line-height:1.15}
  .gmx-hero-arrow{width:25px;height:25px;font-size:19px}
  .gmx-hero-prev{left:4px}.gmx-hero-next{right:4px}
  .gmx-hero-dots{bottom:4px;gap:5px}
  .gmx-hero-dots button{width:5px;height:5px}.gmx-hero-dots button.active{width:14px}
 }
 @media(prefers-reduced-motion:reduce){.gmx-hero-track{transition:none!important}}
 `}</style>
 <div className="trust-strip"><span><Truck/> International shipping support</span><span><ShieldCheck/> Secure shopping experience</span><span><Package/> Carefully selected collections</span><span><Globe/> Made in India, for the world</span></div>
 <section className="section"><div className="section-head"><div><label>FIND YOUR NEXT FAVOURITE</label><h2>Shop by <i>collection</i></h2></div><button className="view-all-collections-btn" onClick={openAllCollections}>VIEW ALL COLLECTIONS <ArrowRight size={16}/></button></div><div className="category-grid" style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:'26px 18px',alignItems:'start'}}>{cats.slice(1).map(c=><button key={c} className="category-tile" onClick={()=>openCategory(c)} style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'flex-start',gap:12,width:'100%',minWidth:0,padding:'10px 7px 12px',border:'1px solid rgba(216,179,106,.42)',borderRadius:18,background:'linear-gradient(180deg,#fffdf9 0%,#fff7f8 100%)',boxShadow:'0 7px 22px rgba(35,25,12,.08)',cursor:'pointer',textAlign:'center',boxSizing:'border-box',overflow:'visible'}}><img src={CATEGORY_THUMBNAILS[c]} alt={c} loading="lazy" style={{position:'static',display:'block',flex:'0 0 auto',width:'clamp(112px, 15vw, 164px)',height:'clamp(112px, 15vw, 164px)',maxWidth:'100%',aspectRatio:'1 / 1',objectFit:'cover',objectPosition:'center',borderRadius:'50%',border:'4px solid #d8b36a',outline:'3px solid rgba(216,179,106,.20)',boxShadow:'0 9px 24px rgba(35,25,12,.22),0 0 0 5px rgba(255,255,255,.92)',background:'#fff'}}/><span className="gmx-category-name">{c}</span></button>)}</div></section>
 <section className="section tinted new-arrivals-section"><div className="section-head"><div><label>FRESH FROM OUR CURATION</label><h2>New <i>arrivals</i></h2></div><button className="text-link" onClick={()=>setPage('shop')}>SHOP NEW ARRIVALS →</button></div>{cards(catalog.slice(0,9),true)}</section>
 <section className="editorial"><div><label>THE ART OF INDIAN LIVING</label><h2>Tradition, with<br/><i>a world view.</i></h2><p>From expressive ethnic wear to meaningful spiritual essentials, discover pieces that carry the warmth and artistry of India.</p><button className="solid" onClick={()=>openCategory('Spiritual & Puja Essentials')}>DISCOVER THE EDIT <ArrowRight size={16}/></button></div><img src={catalog[10]?.image || seed[10]?.image || ''}/></section>
 <section className="section"><div className="section-head"><div><label>OUR MOST-LOVED PICKS</label><h2>Customer <i>favourites</i></h2></div><button className="text-link" onClick={()=>setPage('shop')}>EXPLORE ALL →</button></div>{cards(catalog.slice(8,14))}</section>
 <section className="wholesale-band"><div><label>FOR RETAILERS · BOUTIQUES · DISTRIBUTORS</label><h2>Bring the best of India<br/>to your <i>market.</i></h2><p>Build a sourcing relationship with GMX INDU ROPA TRADING.</p></div><button className="light-btn" onClick={()=>setPage('wholesale')}>BECOME A BUSINESS PARTNER <ArrowRight/></button></section>
 <section className="section why"><div className="section-head"><div><label>THE GMX PROMISE</label><h2>Rooted in India. <i>Ready for the world.</i></h2></div></div><div className="why-grid">{[['✦','Authentic Indian products','A thoughtful selection inspired by Indian craft, fashion and culture.'],['◇','Curated collections','Distinctive finds across fashion, accessories and lifestyle.'],['↗','International focus','Shopping support designed with global customers in mind.'],['♡','Personal assistance','Our team is here to help with product and bulk enquiries.']].map(x=><div><b>{x[0]}</b><h3>{x[1]}</h3><p>{x[2]}</p></div>)}</div></section>
 <section className="directors"><label>LEADERSHIP · GMX INDU ROPA TRADING</label><div className="ticker"><div>{['Gurpreet Singh','Ilse Ivon Lopez Martinez','Gurpreet Singh','Ilse Ivon Lopez Martinez'].map((n,i)=><span key={i}>{n} <i>✦</i></span>)}</div></div></section></>}
 {isCategoryView&&<div className="category-stickybar" role="navigation" aria-label="Category navigation"><button type="button" onClick={returnFromCategory}><span aria-hidden="true">←</span> Back</button><div className="category-sticky-title">{cat}</div><button type="button" className="category-cart-button" onClick={()=>setCartOpen(true)} aria-label={`Open bag, ${count} items`}><ShoppingBag size={17}/><span>Bag</span><b key={count} className="gmx-cart-count-pop">{count}</b></button></div>}
 {page==='shop'&&<section key={activeCollection} className={'section shop-page '+(isCategoryView?'category-page-enter':'')}>{!isCategoryView&&<div className="collection-navigation"><button type="button" className="collection-back-button" onClick={returnFromCategory} aria-label="Go back to previous page"><span aria-hidden="true">←</span> Back</button><div className="crumb"><button type="button" onClick={()=>{setCat('All Collections');setPage('home')}}>HOME</button><span>/</span><button type="button" onClick={()=>{setCat('All Collections');setPage('shop')}}>SHOP</button><span>/</span><span>{activeCollection.toUpperCase()}</span></div></div>}<div className="section-head"><div><label>THE GMX COLLECTIONS</label><h2>{activeCollection==='All Collections'?'Shop all':activeCollection}</h2><p className="muted">{activeCollection==='All Collections'?'Explore all curated collections.':collectionDescription(activeCollection)}</p><p className="muted">{products.length} curated products</p></div><select className="sort" value={sort} onChange={e=>setSort(e.target.value)}><option>Featured</option><option>Price: Low to High</option><option>Price: High to Low</option></select></div><div className="shop-layout"><aside><b>SHOP CATEGORIES</b>{cats.map(c=><button key={c} className={cat===c?'chosen':''} onClick={()=>openCategory(c)}>{c}</button>)}<hr/><b>COLLECTION NOTES</b><p>Product details and availability are confirmed at checkout. Contact us for bulk quantities.</p></aside><div>{catalogLoading?<p>Loading collection...</p>:products.length?cards(products):<p>No products match this search. Try another term.</p>}</div></div></section>}
 {page==='wishlist'&&<section className="section"><div className="section-head"><div><label>SAVED FOR LATER</label><h2>Your <i>wishlist</i></h2></div></div>{cards(catalog.filter(p=>wish.includes(p.id)))}</section>}
 {page==='checkout'&&<section className="section form-page">
  <div className="crumb">HOME / BAG / CHECKOUT</div><label>SECURE ORDER DETAILS</label><h2>Complete your <i>order.</i></h2>
  <div style={{maxWidth:'900px',display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:'22px',marginTop:'22px'}}>
   <div className="contact-card" id="gmx-checkout-address"><h3>Delivery address</h3>
    {authUser && (addresses.length > 0) && (
      <div style={{display:'grid',gap:'12px'}}>
       {addresses.map((a) => (
        <label key={a.id} style={{display:'flex',gap:'10px',alignItems:'flex-start',border:'1px solid #e8e0d8',borderRadius:'9px',padding:'12px',cursor:'pointer'}}>
         <input type="radio" name="checkout-address" checked={String(selectedAddressId)===String(a.id)} onChange={()=>{setSelectedAddressId(a.id);setCheckoutAddressWarning('')}}/>
         <span><b>{a.label}{a.is_default ? ' · DEFAULT' : ''}</b><br/>{a.recipient_name} · {a.phone}<br/>{a.address_line1}{a.address_line2 ? ', '+a.address_line2 : ''}, {a.city}, {a.state} {a.postal_code}, {a.country}</span>
        </label>
       ))}
      </div>
    )}
    {!authUser&&<><p className="muted">Guest checkout — no account or password required.</p><div className="checkout-guest-address">
      {['name','email','phone','address_line1','address_line2'].map((key)=>{const labels={name:'Full name',email:'Email address',phone:'Phone / WhatsApp',address_line1:'Street address',address_line2:'Apartment / Landmark (optional)'};return <label key={key}>{labels[key]}<input required={key!=='address_line2'} type={key==='email'?'email':'text'} value={guestDetails[key]} onChange={e=>{setGuestDetails(v=>({...v,[key]:e.target.value}));setCheckoutAddressWarning('')}} placeholder={labels[key]}/></label>})}
      <label>City<input list="gmx-city-options" value={guestDetails.city} onChange={e=>{setGuestDetails(v=>({...v,city:e.target.value}));setCheckoutAddressWarning('')}} required placeholder="Select or type city"/><datalist id="gmx-city-options">{(CITY_OPTIONS[countryByName(guestDetails.country)?.[3]]||[]).map(city=><option key={city} value={city}/>)}</datalist></label>
      <label>State / Province{STATE_OPTIONS[countryByName(guestDetails.country)?.[3]]?<select value={guestDetails.state} onChange={e=>{setGuestDetails(v=>({...v,state:e.target.value}));setCheckoutAddressWarning('')}} required><option value="">Select state / province</option>{STATE_OPTIONS[countryByName(guestDetails.country)[3]].map(st=><option key={st} value={st}>{st}</option>)}</select>:<input value={guestDetails.state} onChange={e=>{setGuestDetails(v=>({...v,state:e.target.value}));setCheckoutAddressWarning('')}} required placeholder="Enter state / province"/>}</label>
      <label>Postal / ZIP code<input value={guestDetails.postal_code} onChange={e=>{setGuestDetails(v=>({...v,postal_code:e.target.value}));setCheckoutAddressWarning('')}} required placeholder="Postal / ZIP code"/></label>
      <label>Country<select value={guestDetails.country} onChange={e=>{setGuestDetails(v=>({...v,country:e.target.value,state:'',city:''}));setCheckoutAddressWarning('')}} required><option value="">Select country</option>{countries.map(c=><option key={c[3]} value={c[0]}>{c[0]}</option>)}</select></label>
     </div></>}
    {authUser&&<button className="outline" style={{marginTop:'14px'}} onClick={()=>{setCheckoutAddressWarning('');setPage('account')}}>MANAGE ADDRESSES</button>}
    {checkoutAddressWarning&&<p id="gmx-checkout-address-warning" role="alert" style={{margin:'16px 0 0',padding:'12px 14px',border:'1px solid #f1a5a5',borderLeft:'4px solid #dc2626',borderRadius:'9px',background:'#fff1f2',color:'#b91c1c',fontSize:'14px',fontWeight:800,lineHeight:1.5}}><span aria-hidden="true" style={{marginRight:7}}>⚠</span>{checkoutAddressWarning}</p>}
   </div>
   <div className="contact-card"><h3>Order summary</h3>
    {items.map((p,i)=><div key={`${p.id}-${p.variantId||'base'}-${i}`} style={{display:'flex',justifyContent:'space-between',gap:'12px',padding:'9px 0',borderBottom:'1px solid #eee'}}><span>{p.name} × {p.qty}<small style={{display:'block'}}>{p.variantSize||p.variantColor?`Size: ${p.variantSize||'—'} · Colour: ${p.variantColor||'—'}`:''}</small></span><b>{money(Number(p.price)*p.qty,country)}</b></div>)}
    <p style={{display:'flex',justifyContent:'space-between'}}><span>Subtotal</span><b>{money(total,country)}</b></p>
    <p style={{display:'flex',justifyContent:'space-between'}}><span>Shipping</span><b>{shippingLoading?'Loading…':shippingSetting?money(checkoutShipping,country):'To be confirmed'}</b></p>
    <p style={{display:'flex',justifyContent:'space-between'}}><span>Import duty</span><b>{shippingSetting?money(checkoutDuty,country):'To be confirmed'}</b></p>
    {shippingLoadError&&<p className="muted">{shippingLoadError}</p>}
    {shippingSetting&&freeShippingReached&&<p className="muted">Free shipping applied.</p>}
    <p style={{display:'flex',justifyContent:'space-between',fontSize:'18px',borderTop:'1px solid #ddd',paddingTop:'12px'}}><b>Estimated total</b><b>{money(shippingSetting?checkoutGrandTotal:checkoutSubtotal,country)}</b></p>
    <div style={{marginTop:'18px',paddingTop:'16px',borderTop:'1px solid #e8e0d8'}}>
     <h3 style={{marginBottom:'12px'}}>Payment method</h3>
     <div style={{border:'1px solid #e8e0d8',borderRadius:'9px',padding:'14px',background:'#faf8f5'}}>
      <b>Mercado Pago · Mexico</b>
      <p style={{margin:'8px 0'}}>Click the button below to open the secure payment page provided by GMX. Your order will first be saved with payment status Pending.</p>
      <p className="muted" style={{marginBottom:0}}>The payment link is managed by the merchant. The amount and order details may need to be entered or selected on Mercado Pago's page.</p>
     </div>
    </div>
    <p className="muted">After the order is saved, use the button on the confirmation page to open Mercado Pago in this tab. Your payment remains Pending until the merchant verifies it. Import duty and final shipping charges may be confirmed before dispatch.</p>
    <button className="solid full" disabled={orderBusy||!items.length||shippingLoading} onClick={placeCustomerOrder}>{orderBusy?'SAVING ORDER...':'PLACE ORDER · CONTINUE TO PAYMENT'}</button>
   </div>
  </div>
  <button className="text-link" style={{marginTop:'20px'}} onClick={()=>{setPage('home');setCartOpen(true)}}>← BACK TO SHOPPING BAG</button>
 </section>}
 {page==='order-success'&&<section className="section form-page" style={{textAlign:'center',maxWidth:'760px',margin:'0 auto'}}>
  <div style={{fontSize:'48px',color:'#267a4b'}}>✓</div><label>ORDER RECEIVED</label><h2>Your order is <i>confirmed.</i></h2>
  <p>Thank you for shopping with GMX INDU ROPA TRADING. Your order has been saved and is currently awaiting processing.</p>
  {lastPlacedOrder&&<div className="contact-card" style={{textAlign:'left',margin:'24px auto',maxWidth:'520px'}}><p><b>Order number:</b> {lastPlacedOrder.order_number}</p><p><b>Status:</b> Pending</p><p><b>Total:</b> {new Intl.NumberFormat(undefined,{style:'currency',currency:lastPlacedOrder.currency||country}).format(Number(lastPlacedOrder.total)||0)}</p></div>}
  <p className="muted">Your order has been saved. If Mercado Pago did not open, use the payment link below. Payment status will remain Pending until GMX verifies the payment.</p>
  <a className="solid" href="https://link.mercadopago.com.mx/gmxinduropa" target="_self">OPEN MERCADO PAGO</a>
  <button className="solid" onClick={()=>setPage('account')}>VIEW MY ORDERS</button> <button className="outline" onClick={()=>{setPage('shop');setCat('All Collections')}}>CONTINUE SHOPPING</button>
 </section>}
 {page==='wholesale'&&<section className="section form-page"><label>GLOBAL SOURCING · WHOLESALE & EXPORT</label><h2>Become our international<br/><i>business partner.</i></h2><p>Partner with GMX INDU ROPA TRADING to source authentic Indian fashion, spiritual products, traditional accessories and lifestyle collections for your market.</p><form onSubmit={e=>{e.preventDefault();setNotice('Thank you. Your enquiry has been prepared. Please send it to our team on WhatsApp.');}}><div className="form-grid">{['Full Name','Company Name','Country','Email','WhatsApp Number','Product Category','Required Quantity'].map((x,i)=><label>{x}<input required={i===0||i===3} placeholder={x}/></label>)}</div><label>Message<textarea placeholder="Tell us about the products and quantities you are interested in."/></label><button className="solid">SUBMIT ENQUIRY <ArrowRight/></button><a className="wa-inline" href={wa} target="_blank">OR CHAT WITH OUR TEAM ON WHATSAPP</a></form></section>}
 {page==='contact'&&<section className="section form-page"><label>WE'D LOVE TO HEAR FROM YOU</label><h2>Let's <i>connect.</i></h2><p>For product questions, order support and international business enquiries.</p><div className="contact-card"><h3>GMX INDU ROPA TRADING</h3><p><b>Mexico Business Address:</b><br/>282, Calle Camino de la Cooperacion,<br/>Colonia-Campestre Aragon,<br/>Ciudad de Mexico, Mexico – 07530</p><p>WhatsApp: +52 56 5012 9293</p><a href={wa} target="_blank" className="solid">CHAT ON WHATSAPP</a></div></section>}
 {page==='account'&&<section className="section form-page">
  <label>YOUR GMX ACCOUNT</label><h2>{authUser?<>Welcome <i>back.</i></>:<>Welcome to <i>GMX.</i></>}</h2>
  {authUser?
   <div style={{maxWidth:'820px',display:'grid',gap:'22px'}}>
    <div className="contact-card">
     <h3>Account details</h3><p><b>Email:</b> {authUser.email}</p>
     <form onSubmit={saveCustomerProfile} style={{display:'grid',gap:'12px',marginTop:'18px'}}>
      <label>Full Name<input value={customerProfile.full_name} onChange={e=>setCustomerProfile(v=>({...v,full_name:e.target.value}))} placeholder="Your full name" required autoComplete="name"/></label>
      <label>Mobile Number<input type="tel" value={customerProfile.phone} onChange={e=>setCustomerProfile(v=>({...v,phone:e.target.value}))} placeholder="Country code + mobile number" required autoComplete="tel"/></label>
      <button className="solid" type="submit" disabled={profileBusy}>{profileBusy?'SAVING...':'SAVE PROFILE'}</button>
     </form>
     <div style={{marginTop:'22px',paddingTop:'18px',borderTop:'1px solid #e8e0d8'}}>
       <h3>My Orders</h3>
       {ordersBusy?<p>Loading your orders...</p>:orderHistory.length===0?<p>You have not placed any orders yet.</p>:<div style={{display:'grid',gap:'14px',marginTop:'14px'}}>{orderHistory.map(o=><div key={o.id} style={{border:'1px solid #e8e0d8',borderRadius:'10px',padding:'15px'}}>
        <div style={{display:'flex',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'}}><b>{o.order_number||'Order'}</b><span style={{border:'1px solid #d8c7ae',borderRadius:'20px',padding:'4px 10px',fontSize:'12px'}}>{o.status||'Pending'}</span></div>
        <p style={{margin:'8px 0'}}>Date: {o.created_at?new Date(o.created_at).toLocaleString():'—'} · Total: {new Intl.NumberFormat(undefined,{style:'currency',currency:o.currency||country}).format(Number(o.total)||0)}</p>
        <p style={{margin:'6px 0',fontSize:'14px'}}>Payment: <b>{{usdt:'USDT · Polygon',mexico:'Mexico Bank Transfer',usa:'USA Bank Transfer'}[o.payment_method]||o.payment_method||'Not recorded'}</b> · Payment status: <b>{o.payment_status||'Pending'}</b></p>
        {(orderItemsById[o.id]||[]).map(line=><p key={line.id} style={{margin:'5px 0',fontSize:'14px'}}>{line.product_name} × {line.quantity}{line.variant_size||line.variant_color?` · ${line.variant_size||''} ${line.variant_color||''}`:''}</p>)}
        {(o.courier_name||o.tracking_number||o.tracking_url||o.shipped_at)&&<div style={{marginTop:'12px',padding:'13px',border:'1px solid #dbeafe',borderRadius:'10px',background:'#f8fbff'}}>
         <b style={{display:'block',marginBottom:'8px'}}>Shipment & Tracking</b>
         {o.courier_name&&<p style={{margin:'4px 0'}}>Courier: <b>{o.courier_name}</b></p>}
         {o.tracking_number&&<p style={{margin:'4px 0'}}>Tracking Number: <b>{o.tracking_number}</b></p>}
         {o.shipped_at&&<p style={{margin:'4px 0'}}>Dispatch Date: {new Date(o.shipped_at).toLocaleDateString()}</p>}
         {o.tracking_url&&/^https?:\/\//i.test(o.tracking_url)&&<a href={o.tracking_url} target="_blank" rel="noopener noreferrer" style={{display:'inline-block',marginTop:'8px',padding:'9px 14px',borderRadius:'20px',background:'#174ea6',color:'#fff',textDecoration:'none'}}>TRACK SHIPMENT ↗</a>}
        </div>}
        <details style={{marginTop:'9px'}}><summary style={{cursor:'pointer'}}>Delivery address</summary><p>{typeof o.shipping_address==='object'&&o.shipping_address?`${o.shipping_address.recipient_name||''}, ${o.shipping_address.address_line1||''} ${o.shipping_address.address_line2||''}, ${o.shipping_address.city||''}, ${o.shipping_address.state||''} ${o.shipping_address.postal_code||''}, ${o.shipping_address.country||''}`:String(o.shipping_address||'')}</p></details>
       </div>)}</div>}
      </div>
     <button className="outline" onClick={()=>setCartOpen(true)}>VIEW MY BAG</button>
     <button className="outline full" style={{marginTop:'12px'}} onClick={customerLogout}>LOG OUT</button>
    </div>
    <div className="contact-card">
     <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px',flexWrap:'wrap'}}><h3 style={{margin:0}}>My delivery addresses</h3><button className="solid" type="button" onClick={startNewAddress}>+ ADD ADDRESS</button></div>
     {addresses.length===0?<p style={{marginTop:'18px'}}>You have not saved a delivery address yet.</p>:<div style={{display:'grid',gap:'14px',marginTop:'18px'}}>{addresses.map(a=><div key={a.id} style={{border:'1px solid #e8e0d8',borderRadius:'10px',padding:'16px'}}><div style={{display:'flex',justifyContent:'space-between',gap:'10px',flexWrap:'wrap'}}><b>{a.label} {a.is_default?' · DEFAULT':''}</b><div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}><button className="outline" type="button" onClick={()=>startEditAddress(a)}>EDIT</button><button className="outline" type="button" onClick={()=>deleteCustomerAddress(a.id)}>DELETE</button></div></div><p style={{margin:'10px 0 4px'}}><b>{a.recipient_name}</b> · {a.phone}</p><p style={{margin:0}}>{a.address_line1}{a.address_line2?', '+a.address_line2:''}, {a.city}, {a.state} {a.postal_code}, {a.country}</p>{!a.is_default&&<button className="text-link" type="button" disabled={addressBusy} onClick={()=>makeDefaultAddress(a.id)} style={{marginTop:'10px'}}>MAKE DEFAULT ADDRESS</button>}</div>)}</div>}
     {addressFormOpen&&<form className="address-editor-form" onSubmit={saveCustomerAddress} style={{display:'grid',gap:'12px',marginTop:'22px',paddingTop:'18px',borderTop:'1px solid #e8e0d8'}}>
      <h3>{editingAddressId?'Edit delivery address':'Add delivery address'}</h3>
      <label>Address Label<select value={addressForm.label} onChange={e=>setAddressForm(v=>({...v,label:e.target.value}))}><option>Home</option><option>Office</option><option>Other</option></select></label>
      <label>Recipient Name<input value={addressForm.recipient_name} onChange={e=>setAddressForm(v=>({...v,recipient_name:e.target.value}))} required/></label>
      <label>Mobile Number<input type="tel" value={addressForm.phone} onChange={e=>setAddressForm(v=>({...v,phone:e.target.value}))} required/></label>
      <label>Address Line 1<input value={addressForm.address_line1} onChange={e=>setAddressForm(v=>({...v,address_line1:e.target.value}))} placeholder="House / Building / Street" required/></label>
      <label>Address Line 2 (Optional)<input value={addressForm.address_line2} onChange={e=>setAddressForm(v=>({...v,address_line2:e.target.value}))} placeholder="Area / Landmark"/></label>
      <div className="form-grid"><label>City<input value={addressForm.city} onChange={e=>setAddressForm(v=>({...v,city:e.target.value}))} required autoComplete="address-level2"/></label><label>Country<select value={addressForm.country} onChange={e=>setAddressForm(v=>({...v,country:e.target.value,state:''}))} required autoComplete="country-name"><option value="">Select country</option>{countries.map(c=><option key={c[3]} value={c[0]}>{c[0]}</option>)}</select></label><label>State / Province{STATE_OPTIONS[countryByName(addressForm.country)?.[3]]?<select value={addressForm.state} onChange={e=>setAddressForm(v=>({...v,state:e.target.value}))} required autoComplete="address-level1"><option value="">Select state / province</option>{STATE_OPTIONS[countryByName(addressForm.country)[3]].map(st=><option key={st}>{st}</option>)}</select>:<input value={addressForm.state} onChange={e=>setAddressForm(v=>({...v,state:e.target.value}))} required autoComplete="address-level1" placeholder="Enter state / province"/>}</label><label>Postal / ZIP Code<input value={addressForm.postal_code} onChange={e=>setAddressForm(v=>({...v,postal_code:e.target.value}))} required autoComplete="postal-code"/></label></div>
      <label style={{display:'flex',alignItems:'center',gap:'9px'}}><input type="checkbox" checked={addressForm.is_default} onChange={e=>setAddressForm(v=>({...v,is_default:e.target.checked}))}/> Set as default delivery address</label>
      <div style={{display:'flex',gap:'10px',flexWrap:'wrap'}}><button className="solid" type="submit" disabled={addressBusy}>{addressBusy?'SAVING...':'SAVE ADDRESS'}</button><button className="outline" type="button" onClick={()=>{setAddressFormOpen(false);setEditingAddressId(null)}}>CANCEL</button></div>
     </form>}
    </div>
   </div>:
   <div className="contact-card" style={{maxWidth:'560px'}}>
    <div style={{display:'flex',gap:'12px',marginBottom:'20px',flexWrap:'wrap'}}>
     <button className={authMode==='login'?'solid':'outline'} onClick={()=>{setAuthMode('login');setAuthMessage('')}}>LOG IN</button>
     <button className={authMode==='signup'?'solid':'outline'} onClick={()=>{setAuthMode('signup');setAuthMessage('')}}>CREATE ACCOUNT</button>
    </div>
    <form onSubmit={submitCustomerAuth}>
     {authMode==='signup'&&<label>Full Name<input value={authName} onChange={e=>setAuthName(e.target.value)} placeholder="Your full name" required autoComplete="name"/></label>}
     <label>Email Address<input type="email" value={authEmail} onChange={e=>setAuthEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label>
     <label>Password<input type="password" value={authPassword} onChange={e=>setAuthPassword(e.target.value)} placeholder="At least 6 characters" required minLength={6} autoComplete={authMode==='signup'?'new-password':'current-password'}/></label>
     <button className="solid full" type="submit" disabled={authBusy}>{authBusy?'PLEASE WAIT...':authMode==='signup'?'CREATE ACCOUNT':'LOG IN'}</button>
    </form>
    {authMessage&&<p role="status" style={{marginTop:'14px'}}>{authMessage}</p>}
    <p style={{marginTop:'18px'}}>You can also continue shopping as a guest. Your bag is saved on this device.</p>
    <button className="outline full" onClick={()=>setCartOpen(true)}>VIEW MY BAG</button>
   </div>}
  </section>}
 {page==='track-order'&&<section className="section form-page" style={{maxWidth:'900px',margin:'0 auto'}}>
  <div className="crumb">HOME / CUSTOMER CARE / TRACK MY ORDER</div>
  <label>CUSTOMER CARE</label><h2>Track your <i>order.</i></h2>
  <p>Enter the order number shown in your order confirmation. For privacy, this page searches only orders in your signed-in GMX account.</p>
  {ordersBusy?<p>Loading your orders...</p>:<form onSubmit={findCustomerOrder} style={{display:'flex',gap:'10px',flexWrap:'wrap',margin:'22px 0'}}>
   <input value={trackOrderQuery} onChange={e=>{setTrackOrderQuery(e.target.value);setTrackOrderMessage('');setTrackOrderResult(null)}} placeholder="Enter order number (e.g. GMX-...)" required style={{flex:'1 1 260px',minWidth:0,padding:'13px',border:'1px solid #ddd',borderRadius:'8px'}}/>
   <button className="solid" type="submit">TRACK ORDER</button>
  </form>}
  {trackOrderMessage&&<p role="status">{trackOrderMessage}</p>}
  {trackOrderResult&&<div className="contact-card" style={{marginTop:'18px'}}>
   <div style={{display:'flex',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'}}><h3 style={{margin:0}}>{trackOrderResult.order_number||'Your order'}</h3><b>{trackOrderResult.status||'Pending'}</b></div>
   <p>Date: {trackOrderResult.created_at?new Date(trackOrderResult.created_at).toLocaleString():'—'}</p>
   <p>Total: {new Intl.NumberFormat(undefined,{style:'currency',currency:trackOrderResult.currency||country}).format(Number(trackOrderResult.total)||0)}</p>
   {(orderItemsById[trackOrderResult.id]||[]).map(line=><p key={line.id}>{line.product_name} × {line.quantity}</p>)}
   {(trackOrderResult.courier_name||trackOrderResult.tracking_number||trackOrderResult.tracking_url)&&<div style={{borderTop:'1px solid #eee',paddingTop:'12px',marginTop:'12px'}}>
    {trackOrderResult.courier_name&&<p>Courier: <b>{trackOrderResult.courier_name}</b></p>}
    {trackOrderResult.tracking_number&&<p>Tracking number: <b>{trackOrderResult.tracking_number}</b></p>}
    {trackOrderResult.tracking_url&&/^https?:\/\//i.test(trackOrderResult.tracking_url)&&<a href={trackOrderResult.tracking_url} target="_blank" rel="noopener noreferrer">TRACK WITH COURIER ↗</a>}
   </div>}
   {!trackOrderResult.tracking_number&&!trackOrderResult.tracking_url&&<p className="muted">Shipment tracking details will appear here after dispatch details are added to your order.</p>}
  </div>}
  <button className="outline" style={{marginTop:'18px'}} onClick={()=>setPage('account')}>VIEW MY ACCOUNT & ORDERS</button>
 </section>}
 {page==='policy'&&<section className="section form-page" style={{maxWidth:'900px',margin:'0 auto'}}>
  <div className="crumb">HOME / CUSTOMER CARE / {policyPage.toUpperCase()}</div>
  <label>GMX INDU ROPA TRADING · CUSTOMER CARE</label><h2>{policyPage}</h2>
  {policyPage==='Shipping Policy'&&<>
   <p>Shipping availability and charges depend on the delivery destination. Where configured, the checkout displays the applicable shipping charge and estimated import duty. If a destination rate is not configured, our team will confirm the applicable charges before dispatch.</p>
   <p>International delivery timelines and final charges should be confirmed with our team for your destination before the order is dispatched.</p>
  </>}
  {policyPage==='Returns & Refunds'&&<>
   <p>For return, replacement or refund enquiries, please contact GMX INDU ROPA TRADING with your order number and the reason for your request.</p>
   <p>Return eligibility, timelines and any applicable conditions must be confirmed by our customer-care team for the specific order before a return is sent.</p>
  </>}
  {policyPage==='Privacy Policy'&&<>
   <p>GMX INDU ROPA TRADING uses the account, contact and delivery information you provide to support account access, order processing and customer service.</p>
   <p>For questions about your information or a privacy-related request, please contact our team using the WhatsApp contact details on this website.</p>
  </>}
  {policyPage==='Terms & Conditions'&&<>
   <p>Product availability, order details and delivery information are subject to confirmation by GMX INDU ROPA TRADING.</p>
   <p>At present, online payment is not collected through this website. Orders are recorded as pending while our team confirms shipping, duties, taxes and payment arrangements with the customer.</p>
   <p>Please contact our team if you need clarification about a product or order before proceeding.</p>
  </>}
  <div className="contact-card" style={{marginTop:'22px'}}><h3>Need help?</h3><p>Share your order number or enquiry with our customer-care team.</p><a className="solid" href={wa} target="_blank" rel="noopener noreferrer">CONTACT US ON WHATSAPP</a></div>
  <button className="outline" style={{marginTop:'18px'}} onClick={()=>setPage('home')}>BACK TO HOME</button>
 </section>}
 {page!=='product'&&<footer><div className="footer-main"><div className="footer-brand"><img src={gmxRoundEmblem} alt="GMX Indu Ropa Trading emblem" style={{width:"clamp(170px, 17vw, 220px)",maxWidth:"100%",height:"auto",aspectRatio:"1 / 1",objectFit:"contain",display:"block",marginBottom:"14px"}}/><h3>GMX INDU ROPA TRADING</h3><p>Bringing India's Heritage & Fashion to the World.</p><a href={wa} target="_blank" rel="noopener noreferrer">WHATSAPP: +52 56 5012 9293</a></div><div><b>EXPLORE</b>{cats.slice(1).map(c=><button onClick={()=>{setCat(c);setPage('shop')}}>{c}</button>)}</div><div><b>CUSTOMER CARE</b>{['Track My Order','Shipping Policy','Returns & Refunds','Privacy Policy','Terms & Conditions'].map(c=><button key={c} onClick={()=>openFooterPage(c)}>{c}</button>)}</div><div><b>BUSINESS</b><button onClick={()=>setPage('wholesale')}>Wholesale & Export</button><button onClick={()=>setPage('wholesale')}>Become a Distributor</button><button onClick={()=>setPage('contact')}>Contact Us</button><p><b>Mexico:</b><br/>GMX INDU ROPA TRADING,<br/>282, Calle Camino de la Cooperacion,<br/>Colonia-Campestre Aragon,<br/>Ciudad de Mexico 07530, Mexico</p><p><a href="mailto:gmxinduropatrading@gmail.com">Email: gmxinduropatrading@gmail.com</a></p></div></div><div className="footer-bottom"><span>© 2026 GMX INDU ROPA TRADING. ALL RIGHTS RESERVED.</span><span>MADE WITH CARE IN INDIA ✦</span></div></footer>}
 <a className="whatsapp" href={wa} target="_blank" aria-label="WhatsApp"><MessageCircle/> <span>Chat with us</span></a>
 {cartOpen&&<div className="overlay" onClick={()=>setCartOpen(false)}><aside className="cart-drawer" onClick={e=>e.stopPropagation()}><div className="drawer-head"><h2><button type="button" className="cart-title-back" onClick={()=>setCartOpen(false)} aria-label="Back to previous page">←</button><span>Your bag</span> <small>({count} items)</small></h2></div>{items.length? <>{items.map(p=><div className="cart-line"><img src={p.variantImage||p.image}/><div><b>{p.name}</b>{(p.variantSize||p.variantColor)&&<small style={{display:'block',margin:'4px 0'}}>Size: {p.variantSize||'—'} · Colour: {p.variantColor||'—'}</small>}<strong>{Number(p.price)>0?money(Number(p.price),country):'Price on request'}</strong><div className="qty"><button onClick={()=>persistCart(items.map(x=>x.id===p.id&&(x.variantId||'base')===(p.variantId||'base')?{...x,qty:Math.max(1,x.qty-1)}:x))}><Minus size={13}/></button>{p.qty}<button onClick={()=>persistCart(items.map(x=>x.id===p.id&&(x.variantId||'base')===(p.variantId||'base')?{...x,qty:x.qty+1}:x))}><Plus size={13}/></button><button className="remove" onClick={()=>persistCart(items.filter(x=>!(x.id===p.id&&(x.variantId||'base')===(p.variantId||'base'))))}>Remove</button></div></div></div>)}<div className="cart-total"><span>Subtotal · indicative</span><b>{money(total,country)}</b></div><p className="muted">Shipping, duties and applicable taxes are calculated after destination and shipping method are confirmed.</p><button className="solid full" onClick={openCheckout}>CONTINUE TO CHECKOUT</button></>:<div className="empty"><ShoppingBag size={36}/><h3>Your bag is waiting</h3><p>Explore the collection and add something special.</p><button className="solid" onClick={()=>{setCartOpen(false);setPage('shop')}}>START SHOPPING</button></div>}</aside></div>}
 {active&&page==='product'&&<section className="section product-detail-page"><div className="product-detail-top"><button className="outline" onClick={()=>{if(window.history.length>1)window.history.back();else{window.history.pushState({},'', '/');setActive(null);setPage('home');}}}>← BACK TO SHOP</button><div className="product-detail-url">{window.location.origin}{productPath(active)}</div></div><div className="product-modal product-detail-layout"><div className="product-gallery" style={{display:'grid',gap:'12px',alignContent:'start',minWidth:0}}>
   <div style={{width:'100%',aspectRatio:'4 / 5',background:'#f7f4f0',borderRadius:'12px',overflow:'hidden',display:'flex',alignItems:'center',justifyContent:'center'}}>
    <img src={activeImages[activeImageIndex]||active.image} alt={`${active.name} - image ${activeImageIndex+1}`} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
   </div>
   {activeImages.length>1&&<div aria-label="Product images" style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(64px,1fr))',gap:'8px'}}>
    {activeImages.map((src,index)=><button key={`${src}-${index}`} type="button" onClick={()=>setActiveImageIndex(index)} aria-label={`View product image ${index+1}`} aria-pressed={activeImageIndex===index} style={{padding:'3px',border:activeImageIndex===index?'2px solid #b7864b':'1px solid #e3ddd5',borderRadius:'8px',background:'#fff',cursor:'pointer',height:'76px',overflow:'hidden'}}>
     <img src={src} alt={`${active.name} thumbnail ${index+1}`} style={{width:'100%',height:'100%',objectFit:'contain'}}/>
    </button>)}
   </div>}
   {activeImages.length>1&&<small style={{color:'#777'}}>{activeImageIndex+1} of {activeImages.length} photos · Select a thumbnail to view</small>}
  </div><div><label>{active.category}</label><h2>{active.name}</h2><div className="rating"><Star fill="currentColor"/> {active.rating} · {active.reviews} reviews</div><h3>{Number(active.price)>0?money(Number(active.price),country):'Price on request'}</h3><p>{active.description}</p><p><b>Origin:</b> {active.origin}</p>{needsVariants(active)&&<div className="variant-picker" style={{margin:'18px 0',padding:'14px',border:'1px solid #e8e0d8',borderRadius:'10px'}}><b style={{display:'block',marginBottom:'8px'}}>SIZE & COLOUR</b>{variantLoading?<p>Loading available sizes and colours...</p>:activeVariants.length===0?<p>Size and colour options are not available for this product yet. Please contact us.</p>:<><label style={{display:'block',margin:'8px 0 8px',fontWeight:700}}>Choose Size</label><select aria-label="Choose product size" value={selectedSize} onChange={e=>{setSelectedSize(e.target.value);const available=activeVariants.filter(x=>splitVariantValues(x.size).includes(e.target.value)).flatMap(x=>splitVariantValues(x.color));setSelectedColor(available[0]||'')}} style={{display:'block',width:'100%',maxWidth:320,minHeight:48,padding:'11px 14px',border:'1px solid #d8d0c8',borderRadius:10,background:'#fff',color:'#332b2b',fontSize:16,fontWeight:700,outlineColor:'#74133f'}}><option value="" disabled>Select a size</option>{sizeOptions.map(v=><option key={v} value={v}>{v}</option>)}</select><label style={{display:'block',margin:'14px 0 8px',fontWeight:700}}>Choose Colour</label><div style={{display:'flex',gap:8,flexWrap:'wrap'}}>{colorOptions.map(v=><button key={v} type="button" onClick={()=>setSelectedColor(v)} style={{padding:'9px 13px',border:selectedColor===v?'2px solid #74133f':'1px solid #d8d0c8',borderRadius:20,background:selectedColor===v?'#f7e8ef':'#fff',color:'#332b2b',fontWeight:700,cursor:'pointer'}}>{v}{selectedColor===v?' ✓':''}</button>)}</div><p style={{marginTop:'10px'}}><b>Variant stock:</b> {chosenVariant?.stock??0}{chosenVariant?.sku?<> · <b>SKU:</b> {chosenVariant.sku}</>:null}</p></>}</div>}<p><b>Stock status:</b> {chosenVariant? (chosenVariant.stock>0?'Available':'Out of stock'):(active.stock>0?'Available – subject to confirmation':'Contact us')}</p><div className="qty big"><button onClick={()=>setQty(current=>Math.max(1,current-1))}><Minus/></button>{qty}<button onClick={()=>setQty(current=>current+1)}><Plus/></button></div><button className="solid full gmx-animated" disabled={variantLoading||(needsVariants(active)&&(!chosenVariant||chosenVariant.stock<1))||loadingAction==='detail-add'} onClick={e=>runAction('detail-add',()=>{add(active,qty,chosenVariant||null,e.currentTarget)})}>{actionSpinner('detail-add')}ADD TO CART</button><button className="outline full" onClick={()=>toggleWish(active)}>♡ ADD TO WISHLIST</button><button className="text-link" onClick={()=>{const url=window.location.origin+productPath(active);if(navigator.share)navigator.share({title:active.name,text:active.description,url});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>showNotice('Product link copied'));}}>SHARE PRODUCT ↗</button><button className="outline full" onClick={()=>{const url=window.location.origin+productPath(active);navigator.clipboard?.writeText(url).then(()=>showNotice('Product link copied'));}}>COPY PRODUCT LINK</button></div></div></section>}
 {cartFlights.map(flight=><div key={flight.id} className="gmx-cart-flight" aria-hidden="true" style={{left:flight.left,top:flight.top,'--fly-x':`${flight.dx}px`,'--fly-y':`${flight.dy}px`,'--mid-x':`${flight.mx}px`,'--mid-y':`${flight.my}px`}}>{flight.image?<img src={flight.image} alt=""/>:<ShoppingBag size={22} color="#74133f"/>}</div>)}
 {notice&&<div className="toast">{notice}</div>}
 </div>
}
