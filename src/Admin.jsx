import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabase';
import { LANGUAGE_OPTIONS } from './translations.js';

const categories = ['Luxury Premium Apparels & Layering','Fine Jewelry Collection','Spiritual & Puja Essentials','Modern Western & Streetwear','Cultural & Multireligious Lines','Aromatics & Lifestyle Fragrances','Indian Handicrafts'];
const clothingCategories = ['Luxury Premium Apparels & Layering','Modern Western & Streetwear','Cultural & Multireligious Lines'];
const westernTerms=/leather jacket|winter coat|coat|sweater|hoodie|tracksuit|track suit|pajama|streetwear/i;
function needsVariants(p){const text=`${p.name||''} ${p.subcategory||''}`;return p.category==='Luxury Premium Apparels & Layering'||p.category==='Modern Western & Streetwear'||(p.category==='Cultural & Multireligious Lines'&&/kurta|abaya|hijab|jutti|topi|apparel|clothing/i.test(text));}
function collectionForProduct(p){
 const stored=String(p.category||'').trim();
 const exact=categories.find(c=>c.toLowerCase()===stored.toLowerCase());
 if(exact)return exact;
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
const blank = { id:'', originalName:'', name:'', sku:'', slug:'', category:'Luxury Premium Apparels & Layering', subcategory:'', description:'', translations:{}, price:'', stock:0, material:'', origin:'India', image:'', images:[], active:true, rating:'', reviews:0 };
const blankVariant = { size:'', color:'', sku:'', stock:0, image_url:'' };
const ORDER_STATUSES = ['Pending','Confirmed','Processing','Shipped','Delivered','Cancelled'];

// MyMemory free endpoint. Missing fields only are translated; manually entered text is preserved.
const wait = ms => new Promise(resolve => window.setTimeout(resolve, ms));
async function translateProductText(text, targetCode) {
  if (!String(text || '').trim()) return '';
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(String(text).trim())}&langpair=en|${encodeURIComponent(targetCode)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Translation service returned ${response.status}`);
  const data = await response.json();
  const translated = data?.responseData?.translatedText;
  if (data?.responseStatus !== 200 || !translated) throw new Error(data?.responseDetails || 'Translation unavailable');
  return translated.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
}
async function fillMissingTranslations(product, current = {}, onProgress) {
  const translations = { ...(current || {}) };
  const fields = ['name','category','subcategory','description'];
  const targets = LANGUAGE_OPTIONS.filter(language => language.value !== 'English');
  let completed = 0, failed = 0;
  for (const language of targets) {
    const entry = { ...(translations[language.value] || {}) };
    for (const field of fields) {
      const source = String(product[field] || '').trim();
      if (!source || String(entry[field] || '').trim()) continue;
      try {
        entry[field] = await translateProductText(source, language.code);
        await wait(350);
      } catch (_) { failed += 1; }
    }
    if (Object.values(entry).some(value => String(value || '').trim())) translations[language.value] = entry;
    completed += 1;
    if (onProgress) onProgress({ completed, total: targets.length, failed });
  }
  return { translations, failed };
}
function parseProductsCsv(text) {
  const rows=[]; let row=[], cell='', quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i], next=text[i+1];
    if(ch==='"' && quoted && next==='"'){cell+='"';i++;}
    else if(ch==='"'){quoted=!quoted;}
    else if(ch===',' && !quoted){row.push(cell);cell='';}
    else if((ch==='\n'||ch==='\r') && !quoted){if(ch==='\r'&&next==='\n')i++;row.push(cell);if(row.some(value=>value.trim()))rows.push(row);row=[];cell='';}
    else cell+=ch;
  }
  row.push(cell);if(row.some(value=>value.trim()))rows.push(row);
  if(rows.length<2) throw new Error('CSV must contain a header row and at least one product row.');
  const headers=rows.shift().map((value,index)=>value.trim().replace(/^\uFEFF/,'').toLowerCase().replace(/[\s-]+/g,'_'));
  return rows.map(values=>Object.fromEntries(headers.map((header,index)=>[header,(values[index]||'').trim()])));
}

// Country and currency options for the GMX target markets and commonly used destinations.
// Selecting a country fills its ISO-2 country code and default currency automatically.
const COUNTRY_OPTIONS = [
  ['Argentina','AR','ARS'],['Australia','AU','AUD'],['Austria','AT','EUR'],['Bangladesh','BD','BDT'],['Belgium','BE','EUR'],
  ['Brazil','BR','BRL'],['Bulgaria','BG','BGN'],['Cambodia','KH','KHR'],['Canada','CA','CAD'],['Chile','CL','CLP'],
  ['China','CN','CNY'],['Colombia','CO','COP'],['Croatia','HR','EUR'],['Cyprus','CY','EUR'],['Czechia','CZ','CZK'],
  ['Denmark','DK','DKK'],['Egypt','EG','EGP'],['Estonia','EE','EUR'],['Finland','FI','EUR'],['France','FR','EUR'],
  ['Germany','DE','EUR'],['Greece','GR','EUR'],['Hong Kong','HK','HKD'],['Hungary','HU','HUF'],['Iceland','IS','ISK'],
  ['India','IN','INR'],['Indonesia','ID','IDR'],['Ireland','IE','EUR'],['Israel','IL','ILS'],['Italy','IT','EUR'],
  ['Japan','JP','JPY'],['Kenya','KE','KES'],['Latvia','LV','EUR'],['Lithuania','LT','EUR'],['Luxembourg','LU','EUR'],
  ['Malaysia','MY','MYR'],['Malta','MT','EUR'],['Mexico','MX','MXN'],['Nepal','NP','NPR'],['Netherlands','NL','EUR'],
  ['New Zealand','NZ','NZD'],['Nigeria','NG','NGN'],['Norway','NO','NOK'],['Pakistan','PK','PKR'],['Philippines','PH','PHP'],
  ['Poland','PL','PLN'],['Portugal','PT','EUR'],['Romania','RO','RON'],['Saudi Arabia','SA','SAR'],['Serbia','RS','RSD'],
  ['Singapore','SG','SGD'],['Slovakia','SK','EUR'],['Slovenia','SI','EUR'],['South Africa','ZA','ZAR'],['South Korea','KR','KRW'],
  ['Spain','ES','EUR'],['Sri Lanka','LK','LKR'],['Sweden','SE','SEK'],['Switzerland','CH','CHF'],['Thailand','TH','THB'],
  ['Turkey','TR','TRY'],['Ukraine','UA','UAH'],['United Arab Emirates','AE','AED'],['United Kingdom','GB','GBP'],
  ['United States','US','USD'],['Vietnam','VN','VND']
].map(([name, code, currency]) => ({name, code, currency})).sort((a,b)=>a.name.localeCompare(b.name));
const CURRENCY_OPTIONS = [
  ['AED','UAE Dirham'],['ARS','Argentine Peso'],['AUD','Australian Dollar'],['BDT','Bangladeshi Taka'],['BGN','Bulgarian Lev'],
  ['BRL','Brazilian Real'],['CAD','Canadian Dollar'],['CHF','Swiss Franc'],['CLP','Chilean Peso'],['CNY','Chinese Yuan'],
  ['COP','Colombian Peso'],['CZK','Czech Koruna'],['DKK','Danish Krone'],['EGP','Egyptian Pound'],['EUR','Euro'],
  ['GBP','British Pound'],['HKD','Hong Kong Dollar'],['HUF','Hungarian Forint'],['IDR','Indonesian Rupiah'],['ILS','Israeli New Shekel'],
  ['INR','Indian Rupee'],['ISK','Icelandic Krona'],['JPY','Japanese Yen'],['KES','Kenyan Shilling'],['KRW','South Korean Won'],
  ['KHR','Cambodian Riel'],['LKR','Sri Lankan Rupee'],['MXN','Mexican Peso'],['MYR','Malaysian Ringgit'],['NGN','Nigerian Naira'],
  ['NOK','Norwegian Krone'],['NPR','Nepalese Rupee'],['NZD','New Zealand Dollar'],['PHP','Philippine Peso'],['PKR','Pakistani Rupee'],
  ['PLN','Polish Zloty'],['RON','Romanian Leu'],['RSD','Serbian Dinar'],['SAR','Saudi Riyal'],['SEK','Swedish Krona'],
  ['SGD','Singapore Dollar'],['THB','Thai Baht'],['TRY','Turkish Lira'],['UAH','Ukrainian Hryvnia'],['USD','US Dollar'],
  ['VND','Vietnamese Dong'],['ZAR','South African Rand']
].map(([code, name])=>({code,name}));
const money = (value, currency='USD') => {
  const n = Number(value || 0);
  try { return new Intl.NumberFormat(undefined, { style:'currency', currency:currency || 'USD', maximumFractionDigits:2 }).format(n); }
  catch { return `${currency || 'USD'} ${n.toFixed(2)}`; }
};
const currencySymbol = (currency='USD') => {
  try { return new Intl.NumberFormat(undefined, { style:'currency', currency:currency || 'USD' }).formatToParts(0).find(part=>part.type==='currency')?.value || currency; }
  catch { return currency || 'USD'; }
};
function makeSlug(name, sku) {
  const base = (name || 'product').toLowerCase().trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') || 'product';
  const suffix = (sku || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g,'-').replace(/^-+|-+$/g,'');
  return suffix ? `${base}-${suffix}` : `${base}-${Date.now().toString(36)}`;
}

export default function Admin() {
  const [loading,setLoading]=useState(true), [authorized,setAuthorized]=useState(false), [activeTab,setActiveTab]=useState('products');
  const [products,setProducts]=useState([]), [orders,setOrders]=useState([]), [orderItems,setOrderItems]=useState([]), [message,setMessage]=useState('');
  const [toast,setToast]=useState(null), [confirmDialog,setConfirmDialog]=useState(null);
  function showToast(text,type='success'){setToast({text,type});window.setTimeout(()=>setToast(null),2000);}
  function askConfirm({title,description,confirmLabel='Delete',onConfirm}){setConfirmDialog({title,description,confirmLabel,onConfirm});}
  async function runConfirmedAction(){const action=confirmDialog?.onConfirm;setConfirmDialog(null);if(action)await action();}
  const [productCategoryFilter,setProductCategoryFilter]=useState('All Categories'), [productSearch,setProductSearch]=useState('');
  const [form,setForm]=useState(blank), [photos,setPhotos]=useState([]), [saving,setSaving]=useState(false);
  const [bulkBusy,setBulkBusy]=useState(false), [bulkProgress,setBulkProgress]=useState(''), [bulkImageFiles,setBulkImageFiles]=useState([]), [bulkCsvFile,setBulkCsvFile]=useState(null);
  const photoPreviews=useMemo(()=>photos.map(file=>({file,url:URL.createObjectURL(file)})),[photos]);
  useEffect(()=>()=>photoPreviews.forEach(item=>URL.revokeObjectURL(item.url)),[photoPreviews]);
  function selectProductPhotos(fileList){const selected=Array.from(fileList||[]).filter(file=>file.type.startsWith('image/'));setPhotos(prev=>[...prev,...selected]);}
  const [selectedProduct,setSelectedProduct]=useState(null), [variants,setVariants]=useState([]), [variantForm,setVariantForm]=useState(blankVariant), [variantPhoto,setVariantPhoto]=useState(null), [variantSaving,setVariantSaving]=useState(false), [variantMessage,setVariantMessage]=useState('');
  const [orderFilter,setOrderFilter]=useState('All'), [updatingOrder,setUpdatingOrder]=useState(''), [orderMessage,setOrderMessage]=useState(''), [savingTracking,setSavingTracking]=useState('');
  const [shippingRates,setShippingRates]=useState([]), [shippingForm,setShippingForm]=useState({id:'',country_code:'',country_name:'',currency:'USD',shipping_charge:'0',free_shipping_minimum:'',duty_percent:'0',active:true}), [shippingMessage,setShippingMessage]=useState(''), [shippingSaving,setShippingSaving]=useState(false);

  useEffect(()=>{ checkUser(); },[]);
  async function checkUser(){
    setLoading(true);
    const {data:auth,error:authError}=await supabase.auth.getSession();
    if(authError || !auth?.session){setAuthorized(false);setLoading(false);return;}
    const {data:profile,error}=await supabase.from('profiles').select('role').eq('id',auth.session.user.id).maybeSingle();
    if(error || profile?.role!=='admin'){setAuthorized(false);setMessage(error?.message || 'This account does not have admin access.');setLoading(false);return;}
    setAuthorized(true); await Promise.all([loadProducts(),loadOrders(),loadShippingRates()]); setLoading(false);
  }
  async function login(e){
    e.preventDefault(); setMessage('');
    const email=e.currentTarget.email.value.trim(), password=e.currentTarget.password.value;
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error){setMessage(error.message);return;} await checkUser();
  }
  async function logout(){
    await supabase.auth.signOut(); setAuthorized(false);setProducts([]);setOrders([]);setOrderItems([]);setForm({...blank});closeVariants();setMessage('Logged out.');
  }
  async function loadProducts(){
    const {data,error}=await supabase.from('products').select('*').order('created_at',{ascending:false});
    if(error){setMessage('Could not load products: '+error.message);return;} setProducts((data||[]).map(p=>({...p,category:collectionForProduct(p)})));
  }
  async function uploadImages(files, prefix='product'){
    const urls=[];
    for(const file of files){
      const safe=file.name.replace(/[^a-zA-Z0-9.-]/g,'-'), fileName=`${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,8)}-${safe}`;
      const {error}=await supabase.storage.from('product-images').upload(fileName,file,{contentType:file.type,upsert:false});
      if(error)throw new Error('Image upload failed: '+error.message);
      const {data}=supabase.storage.from('product-images').getPublicUrl(fileName);
      if(data?.publicUrl)urls.push(data.publicUrl);
    }
    return urls;
  }
  function editProduct(p){
    const imgs=Array.isArray(p.images)?p.images.filter(Boolean):[];
    const all=imgs.length?imgs:(p.image?[p.image]:[]);
    setForm({id:p.id,originalName:p.name||'',name:p.name||'',sku:p.sku||'',slug:p.slug||'',category:collectionForProduct(p),subcategory:p.subcategory||'',description:p.description||'',translations:p.translations&&typeof p.translations==='object'?p.translations:{},price:p.price??'',stock:p.stock??0,material:p.material||'',origin:p.origin||'India',image:p.image||all[0]||'',images:all,active:p.active??true,rating:p.rating??'',reviews:p.reviews??0});
    setPhotos([]);window.scrollTo(0,0);setActiveTab('products');
  }
  async function saveProduct(e){
    e.preventDefault();
    if(!form.name.trim()){setMessage('Please enter product name.');return;}
    if(form.price==='' || Number(form.price)<0 || !Number.isFinite(Number(form.price))){setMessage('Please enter a valid product price.');return;}
    setSaving(true);setMessage('Saving product...');
    try{
      const uploaded=photos.length?await uploadImages(photos):[];
      const existing=(form.images||[]).filter(Boolean);
      const allImages=[...existing,...uploaded];
      const primaryImage=allImages[0]||form.image||'';
      const slug=form.slug && form.name.trim()===form.originalName?form.slug:makeSlug(form.name,form.sku);
      const baseProduct={name:form.name.trim(),sku:form.sku.trim()||null,slug,category:form.category,subcategory:form.subcategory.trim()||null,description:form.description.trim()||null,price:Number(form.price),base_currency:'USD',stock:Math.max(0,Number(form.stock)||0),material:form.material.trim()||null,origin:form.origin.trim()||'India',image:primaryImage||null,images:allImages,active:Boolean(form.active),rating:form.rating===''?null:Number(form.rating),reviews:Math.max(0,Number(form.reviews)||0)};
      setMessage('Generating missing product translations...');
      const translated=await fillMissingTranslations(baseProduct,form.translations||{});
      const record={...baseProduct,translations:translated.translations};
      if(translated.failed) setMessage(`Some translations could not be generated (${translated.failed} field(s)); available translations will still be saved.`);
      const result=form.id?await supabase.from('products').update(record).eq('id',form.id):await supabase.from('products').insert(record);
      if(result.error)throw result.error;
      setMessage('');showToast(translated.failed?`Product saved; ${translated.failed} translation field(s) unavailable`:(form.id?'Your product updated successfully':'Your product added successfully'));setForm({...blank});setPhotos([]);await loadProducts();
    }catch(err){setMessage('Save failed: '+(err.message||'Unknown error'));}finally{setSaving(false);}
  }

  function normalizeImageMatch(value) {
    return String(value || '').split('/').pop().replace(/\.[^.]+$/,'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'');
  }
  function imagesForBulkRow(row, name, sku, files) {
    const imageReference = String(row.image || '').trim();
    const explicit = /^https?:\/\//i.test(imageReference) ? imageReference : '';
    const keys = [sku, name, imageReference].filter(Boolean).map(normalizeImageMatch);
    const matched = (files || []).filter(file => {
      const base = normalizeImageMatch(file.name);
      return keys.some(key => key && (base === key || base.startsWith(key) || key.startsWith(base)));
    });
    return { explicit, matched };
  }
  async function handleBulkCsv(file, imageFiles = bulkImageFiles) {
    if (!file) return;
    setBulkBusy(true); setBulkProgress('Reading CSV...');
    try {
      const csv = await file.text();
      const rows = parseProductsCsv(csv);
      let added=0, skipped=0, failed=0, translationMisses=0, invalidRows=0, duplicateRows=0;
      for (let index=0; index<rows.length; index++) {
        const row=rows[index];
        const name=row.name || row.product_name || '';
        const priceText=String(row.price??'').replace(/[$£€₹,\s]/g,'').trim();
        const price=Number(priceText);
        if (!name || priceText==='' || !Number.isFinite(price) || price<0) { skipped++; invalidRows++; continue; }
        const category=categories.find(item=>item.toLowerCase()===String(row.category||'').toLowerCase()) || collectionForProduct({name,category:row.category||'',subcategory:row.subcategory||'',description:row.description||''});
        const sku=String(row.sku||'').trim();
        try {
          if (sku) {
            const duplicate=await supabase.from('products').select('id').eq('sku',sku).maybeSingle();
            if (duplicate.error) throw duplicate.error;
            if (duplicate.data) { skipped++; duplicateRows++; continue; }
          }
          const matchedImages=imagesForBulkRow(row,name,sku,imageFiles);
          let uploadedImageUrls=[];
          if(matchedImages.matched.length){
            setBulkProgress(`Uploading images ${index+1} of ${rows.length}: ${name}`);
            uploadedImageUrls=await uploadImages(matchedImages.matched,`bulk-${sku||makeSlug(name,'')}`);
          }
          const allProductImages=[...(matchedImages.explicit?[matchedImages.explicit]:[]),...uploadedImageUrls];
          const base={name:name.trim(),sku:sku||null,slug:makeSlug(name,sku),category,subcategory:row.subcategory||null,description:row.description||null,price,base_currency:'USD',stock:Math.max(0,Number(row.stock)||0),material:row.material||null,origin:row.origin||'India',image:allProductImages[0]||null,images:allProductImages,active:!['false','0','no','hidden'].includes(String(row.active||'true').toLowerCase()),rating:null,reviews:0};
          setBulkProgress(`Translating ${index+1} of ${rows.length}: ${name}`);
          const translated=await fillMissingTranslations(base,{});
          translationMisses+=translated.failed;
          const {error}=await supabase.from('products').insert({...base,translations:translated.translations});
          if(error) throw error;
          added++;
        } catch(error) { failed++; console.error('Bulk product row failed:', {row,error}); }
      }
      await loadProducts();
      setBulkProgress(`Bulk upload finished: ${added} added, ${skipped} skipped, ${failed} failed.\nSkipped because required name/price is missing or invalid: ${invalidRows}.\nSkipped because SKU already exists: ${duplicateRows}.\nTranslation fields unavailable: ${translationMisses}.`);
      showToast(`${added} product(s) uploaded`);
    } catch(error) { setBulkProgress(`Bulk upload failed: ${error.message||'Invalid CSV'}`); }
    finally { setBulkBusy(false); }
  }

  async function toggleProductArchive(product){
    const nextActive=product.active===false;
    const action=nextActive?'restore':'archive';
    if(!window.confirm(nextActive?'Restore this product to the customer website?':'Archive this product? It will be hidden from the customer website, while existing orders remain unchanged.'))return;
    setMessage(nextActive?'Restoring product...':'Archiving product...');
    const {error}=await supabase.from('products').update({active:nextActive}).eq('id',product.id);
    if(error){setMessage('Could not '+action+' product: '+error.message);return;}
    setProducts(prev=>prev.map(p=>p.id===product.id?{...p,active:nextActive}:p));
    if(selectedProduct?.id===product.id)setSelectedProduct(prev=>prev?{...prev,active:nextActive}:prev);
    setMessage(nextActive?'Product restored and visible on the website.':'Product archived. It is hidden from the website; existing order records are preserved.');
  }
  async function deleteProduct(id){
    askConfirm({title:'Delete this product?',description:'This will permanently remove the product. If it is linked to an existing order, deletion may be blocked. You can choose Cancel to keep it safe.',confirmLabel:'Delete product',onConfirm:async()=>{
    const {error}=await supabase.from('products').delete().eq('id',id);
    if(error){
      const msg=String(error.message||'');
      if(msg.includes('order_items_product_id_fkey')||msg.toLowerCase().includes('foreign key')){
        setMessage('This product is linked to an existing order and cannot be permanently deleted. Use ARCHIVE to hide it while keeping order history safe.');
      }else setMessage('Delete failed: '+msg);
      return;
    }
    if(selectedProduct?.id===id)closeVariants();setMessage('');showToast('Product deleted successfully');await loadProducts();
    }});
  }
  function closeVariants(){setSelectedProduct(null);setVariants([]);setVariantForm({...blankVariant});setVariantPhoto(null);setVariantMessage('');}
  async function openVariants(product){
    if(!needsVariants(product)){setVariantMessage('Variants are only available for clothing categories.');return;}
    setSelectedProduct(product);setVariantForm({...blankVariant});setVariantPhoto(null);setVariantMessage('Loading variants...');
    const {data,error}=await supabase.from('product_variants').select('*').eq('product_id',product.id).order('created_at',{ascending:false});
    if(error){setVariants([]);setVariantMessage('Could not load variants: '+error.message);return;}
    setVariants(data||[]);setVariantMessage('');
  }
  async function saveVariant(e){
    e.preventDefault();if(!selectedProduct)return;
    if(!variantForm.size.trim()||!variantForm.color.trim()){setVariantMessage('Please enter both Size and Colour.');return;}
    setVariantSaving(true);setVariantMessage('Saving variant...');
    try{
      let imageUrl=variantForm.image_url.trim();
      if(variantPhoto){const uploaded=await uploadImages([variantPhoto],'variant');imageUrl=uploaded[0]||imageUrl;}
      const record={product_id:selectedProduct.id,size:variantForm.size.trim(),color:variantForm.color.trim(),sku:variantForm.sku.trim()||null,stock:Math.max(0,Number(variantForm.stock)||0),image_url:imageUrl||null,active:true};
      const {error}=await supabase.from('product_variants').insert(record);if(error)throw error;
      setVariantForm({...blankVariant});setVariantPhoto(null);setVariantMessage('Variant saved successfully.');await openVariants(selectedProduct);
    }catch(err){setVariantMessage('Save failed: '+(err.message||'Unknown error'));}finally{setVariantSaving(false);}
  }
  async function deleteVariant(id){
    if(!window.confirm('Delete this Size and Colour variant?'))return;
    const {error}=await supabase.from('product_variants').delete().eq('id',id);
    if(error){setVariantMessage('Delete failed: '+error.message);return;}setVariantMessage('Variant deleted.');await openVariants(selectedProduct);
  }
  async function loadOrders(){
    setOrderMessage('');
    const {data,error}=await supabase.from('orders').select('*').order('created_at',{ascending:false});
    if(error){setOrderMessage('Could not load orders: '+error.message);return;}
    const rows=data||[];setOrders(rows);
    if(rows.length){
      const ids=rows.map(o=>o.id);
      const {data:items,error:itemError}=await supabase.from('order_items').select('*').in('order_id',ids);
      if(itemError){setOrderItems([]);setOrderMessage('Orders loaded, but order items could not be loaded: '+itemError.message);}
      else setOrderItems(items||[]);
    } else setOrderItems([]);
  }
  async function loadShippingRates(){
    setShippingMessage('');
    const {data,error}=await supabase.from('shipping_settings').select('*').order('country_name',{ascending:true});
    if(error){setShippingMessage('Could not load shipping settings: '+error.message);return;}
    setShippingRates(data||[]);
  }
  function selectShippingCountry(countryCode){
    const selected=COUNTRY_OPTIONS.find(c=>c.code===countryCode);
    if(!selected)return;
    setShippingForm(prev=>({...prev,country_code:selected.code,country_name:selected.name,currency:selected.currency}));
  }
  function editShippingRate(rate){
    setShippingForm({id:rate.id,country_code:rate.country_code||'',country_name:rate.country_name||'',currency:rate.currency||'USD',shipping_charge:String(rate.shipping_charge??0),free_shipping_minimum:rate.free_shipping_minimum==null?'':String(rate.free_shipping_minimum),duty_percent:String(rate.duty_percent??0),active:rate.active??true});
    window.scrollTo(0,0);
  }
  async function saveShippingRate(e){
    e.preventDefault();
    if(!shippingForm.country_code.trim()||!shippingForm.country_name.trim()){setShippingMessage('Country code and country name are required.');return;}
    const charge=Number(shippingForm.shipping_charge), duty=Number(shippingForm.duty_percent);
    const minimum=shippingForm.free_shipping_minimum===''?null:Number(shippingForm.free_shipping_minimum);
    if(!Number.isFinite(charge)||charge<0||!Number.isFinite(duty)||duty<0||duty>100||(minimum!==null&&(!Number.isFinite(minimum)||minimum<0))){setShippingMessage('Please enter valid non-negative amounts and duty between 0 and 100.');return;}
    setShippingSaving(true);setShippingMessage('Saving shipping rate...');
    const record={country_code:shippingForm.country_code.trim().toUpperCase(),country_name:shippingForm.country_name.trim(),currency:shippingForm.currency.trim().toUpperCase()||'USD',shipping_charge:charge,free_shipping_minimum:minimum,duty_percent:duty,active:Boolean(shippingForm.active),updated_at:new Date().toISOString()};
    const result=shippingForm.id?await supabase.from('shipping_settings').update(record).eq('id',shippingForm.id):await supabase.from('shipping_settings').insert(record);
    if(result.error){setShippingMessage('Save failed: '+result.error.message);}
    else{setShippingMessage('Shipping rate saved.');setShippingForm({id:'',country_code:'',country_name:'',currency:'USD',shipping_charge:'0',free_shipping_minimum:'',duty_percent:'0',active:true});await loadShippingRates();}
    setShippingSaving(false);
  }
  async function deleteShippingRate(id){
    if(!window.confirm('Delete this country shipping rate?'))return;
    const {error}=await supabase.from('shipping_settings').delete().eq('id',id);
    if(error){setShippingMessage('Delete failed: '+error.message);return;}
    setShippingMessage('Shipping rate deleted.');await loadShippingRates();
  }
  async function deleteOrder(order){
    const orderLabel=order.order_number||order.id;
    askConfirm({title:'Delete this order?',description:`Order ${orderLabel} and its saved order items will be permanently deleted. This action cannot be undone.`,confirmLabel:'Delete order',onConfirm:async()=>{
    setOrderMessage(`Deleting order ${orderLabel}...`);
    // Remove dependent line items first so the order can be deleted when the
    // database uses a restrictive foreign-key relationship.
    const {error:itemDeleteError}=await supabase.from('order_items').delete().eq('order_id',order.id);
    if(itemDeleteError){setOrderMessage('Order was not deleted. Could not remove its order items: '+itemDeleteError.message);return;}
    const {error:orderDeleteError}=await supabase.from('orders').delete().eq('id',order.id);
    if(orderDeleteError){
      setOrderMessage('Order could not be deleted: '+orderDeleteError.message+'. Its order items may already have been removed; refresh the orders list.');
      await loadOrders();
      return;
    }
    setOrders(prev=>prev.filter(o=>o.id!==order.id));
    setOrderItems(prev=>prev.filter(item=>item.order_id!==order.id));
    setOrderMessage('');showToast(`Order ${orderLabel} deleted successfully`);
    }});
  }
  async function updateOrderStatus(orderId,status){
    setUpdatingOrder(orderId);setOrderMessage('Updating order...');
    const {error}=await supabase.from('orders').update({status}).eq('id',orderId);
    if(error){setOrderMessage('Status update failed: '+error.message);}
    else {setOrders(prev=>prev.map(o=>o.id===orderId?{...o,status}:o));setOrderMessage('Order status updated.');}
    setUpdatingOrder('');
  }
  function changeOrderField(orderId,field,value){
    setOrders(prev=>prev.map(o=>o.id===orderId?{...o,[field]:value}:o));
  }
  async function updatePaymentStatus(orderId,paymentStatus){
    setUpdatingOrder(orderId);setOrderMessage('Updating payment status...');
    const payload={payment_status:paymentStatus,paid_at:paymentStatus==='Paid'?new Date().toISOString():null};
    const {error}=await supabase.from('orders').update(payload).eq('id',orderId);
    if(error)setOrderMessage('Payment status update failed: '+error.message);
    else{setOrders(prev=>prev.map(o=>o.id===orderId?{...o,...payload}:o));setOrderMessage('Payment status updated. Please mark Paid only after confirming the Mercado Pago receipt.');}
    setUpdatingOrder('');
  }
  async function saveTracking(order){
    setSavingTracking(order.id);setOrderMessage('Saving tracking details...');
    const payload={
      courier_name:(order.courier_name||'').trim()||null,
      tracking_number:(order.tracking_number||'').trim()||null,
      tracking_url:(order.tracking_url||'').trim()||null,
      shipped_at:order.shipped_at||null
    };
    const {error}=await supabase.from('orders').update(payload).eq('id',order.id);
    if(error)setOrderMessage('Tracking details save failed: '+error.message);
    else setOrderMessage('Tracking details saved successfully.');
    setSavingTracking('');
  }
  const filteredOrders=useMemo(()=>orderFilter==='All'?orders:orders.filter(o=>(o.status||'Pending').toLowerCase()===orderFilter.toLowerCase()),[orders,orderFilter]);
  const productCategoryCounts=useMemo(()=>categories.reduce((acc,category)=>{acc[category]=products.filter(p=>collectionForProduct(p)===category).length;return acc;},{}),[products]);
  const filteredProducts=useMemo(()=>{
    const q=productSearch.trim().toLowerCase();
    return products.filter(p=>{
      const category=collectionForProduct(p);
      const matchesCategory=productCategoryFilter==='All Categories'||category===productCategoryFilter;
      const matchesSearch=!q||[p.name,p.sku,p.subcategory,p.description].some(v=>String(v||'').toLowerCase().includes(q));
      return matchesCategory&&matchesSearch;
    });
  },[products,productCategoryFilter,productSearch]);
  const customers=useMemo(()=>{
    const map=new Map();
    orders.forEach(o=>{const key=o.user_id||o.customer_email||o.id;const old=map.get(key)||{email:o.customer_email||'No email',orders:0,total:0,country:o.country||'—',lastOrder:o.created_at};old.orders++;old.total+=Number(o.total||0);if(!old.lastOrder||new Date(o.created_at)>new Date(old.lastOrder))old.lastOrder=o.created_at;map.set(key,old);});
    return [...map.values()];
  },[orders]);
  const stats=useMemo(()=>({orders:orders.length,pending:orders.filter(o=>(o.status||'Pending').toLowerCase()==='pending').length,sales:orders.reduce((a,o)=>a+Number(o.total||0),0),customers:customers.length,products:products.length}),[orders,customers,products]);
  const itemsFor=(id)=>orderItems.filter(i=>i.order_id===id);
  const addressText=(a)=>{if(!a)return 'No shipping address saved';if(typeof a==='string')return a;return [a.full_name,a.name,a.phone,a.address_line1,a.address_line2,a.address,a.city,a.state,a.postal_code,a.zip,a.country].filter(Boolean).join(', ')||JSON.stringify(a);};

  if(loading)return <main style={s.page}>Loading Admin Panel...</main>;
  if(!authorized)return <main style={s.page}><section style={s.card}><h1>GMX FASHION INDIA</h1><h2>Admin Login</h2><form onSubmit={login}><input name="email" type="email" placeholder="Admin email" required style={s.input}/><input name="password" type="password" placeholder="Password" required style={s.input}/><button style={s.button}>LOGIN</button></form>{message&&<p>{message}</p>}</section></main>;

  return <><style>{`@keyframes gmxToastIn{from{opacity:0;transform:translate(-50%,-44%)}to{opacity:1;transform:translate(-50%,-50%)}}@media(max-width:850px){.gmx-admin-shell{grid-template-columns:1fr!important}.gmx-admin-sidebar{display:none!important}.gmx-admin-workspace{padding:14px!important}.gmx-admin-mobile-nav{display:flex!important;overflow:auto;white-space:nowrap}.gmx-admin-mobile-nav button{flex:0 0 auto}}@media(min-width:851px){.gmx-admin-mobile-nav{display:none!important}}`}</style><main className="gmx-admin-shell" style={s.desktopShell}>
    <aside className="gmx-admin-sidebar" style={s.sidebar}><div style={s.brandMark}>GMX<span>ADMIN</span></div><div style={s.sideCaption}>WORKSPACE</div>{[['dashboard','▦','Dashboard'],['orders','▤','Orders'],['products','◇','Products'],['customers','♙','Customers'],['shipping','⇄','Shipping']].map(([id,ico,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} style={activeTab===id?s.sideActive:s.sideButton}><span style={s.sideIcon}>{ico}</span>{label}</button>)}<div style={s.sideBottom}><span>GMX FASHION INDIA</span><button type="button" onClick={logout} style={s.sideLogout}>Log out ↗</button></div></aside>
    <div className="gmx-admin-workspace" style={s.workspace}><header style={s.topbar}><div><div style={s.eyebrow}>GMX FASHION INDIA / MANAGEMENT</div><h1 className="gmx-admin-title" style={{fontSize:"clamp(23px,2.5vw,32px)",fontWeight:800,letterSpacing:"-.5px",margin:'4px 0 0'}}> {({dashboard:'Dashboard',orders:'Orders',shipping:'Shipping settings',customers:'Customers',products:'Product management'})[activeTab]||'Admin Panel'}</h1></div><div style={s.topbarRight}><span style={s.adminPill}>● Admin workspace</span></div></header>
    <nav className="gmx-admin-nav gmx-admin-mobile-nav" style={s.mobileNav}>{[['dashboard','DASHBOARD'],['orders','ORDERS'],['shipping','SHIPPING'],['customers','CUSTOMERS'],['products','PRODUCTS']].map(([id,label])=><button key={id} type="button" onClick={()=>setActiveTab(id)} style={activeTab===id?s.activeTab:s.tab}>{label}</button>)}</nav>
    {message&&<p style={s.notice}>{message}</p>}
    {toast&&<div role="status" aria-live="polite" style={{...s.toast,...(toast.type==='error'?s.toastError:{})}}><span style={s.toastCheck}>{toast.type==='error'?'!':'✓'}</span>{toast.text}</div>}
    {confirmDialog&&<div style={s.modalBackdrop} role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setConfirmDialog(null);}}><section role="dialog" aria-modal="true" aria-labelledby="gmx-confirm-title" style={s.confirmModal}><div style={s.confirmIcon}>!</div><h2 id="gmx-confirm-title" style={{margin:'0 0 8px',fontSize:'20px',color:'#172033'}}>{confirmDialog.title}</h2><p style={{margin:'0 0 22px',color:'#64748b',lineHeight:1.6}}>{confirmDialog.description}</p><div style={{display:'flex',justifyContent:'flex-end',gap:10,flexWrap:'wrap'}}><button type="button" style={s.cancelButton} onClick={()=>setConfirmDialog(null)}>Cancel</button><button type="button" style={s.confirmDelete} onClick={runConfirmedAction}>{confirmDialog.confirmLabel}</button></div></section></div>}
    {activeTab==='dashboard'&&<section style={s.card}><h2>Dashboard Overview</h2><div style={s.stats}>{[['Total Orders',stats.orders],['Pending Orders',stats.pending],['Customers',stats.customers],['Products',stats.products],['Order Value',money(stats.sales,'USD')]].map(([label,value])=><div key={label} style={s.stat}><small>{label}</small><h2>{value}</h2></div>)}</div><button style={s.secondary} onClick={()=>{loadOrders();loadProducts();}}>REFRESH DASHBOARD</button></section>}
    {activeTab==='orders'&&<section style={s.card}><div style={s.sectionHead}><h2>Customer Orders ({orders.length})</h2><button type="button" style={s.secondary} onClick={loadOrders}>REFRESH</button></div>{orderMessage&&<p style={s.notice}>{orderMessage}</p>}<label>Filter Orders</label><select style={s.input} value={orderFilter} onChange={e=>setOrderFilter(e.target.value)}>{['All',...ORDER_STATUSES].map(v=><option key={v}>{v}</option>)}</select>
      {filteredOrders.length===0&&<p>No orders found for this filter.</p>}
      {filteredOrders.map(o=><article key={o.id} style={s.order}><div style={s.sectionHead}><div><b>Order: {o.order_number||o.id}</b><p>{o.customer_email||'No customer email'} · {o.country||'Country not set'} · {new Date(o.created_at).toLocaleString()}</p></div><div style={{display:'flex',alignItems:'center',gap:'10px',flexWrap:'wrap'}}><strong style={{fontSize:'18px',color:'#123b75'}}>{money(o.total,o.currency||'USD')}</strong><button type="button" style={s.delete} onClick={()=>deleteOrder(o)}>DELETE ORDER</button></div></div><p><b>Delivery:</b> {addressText(o.shipping_address)}</p><div style={{...s.statusRow,marginTop:'12px'}}><label>Payment Status</label><strong style={{color:o.payment_status==='Paid'?'#16803c':'#a16207'}}>{o.payment_status||'Pending'}</strong><select style={{...s.input,maxWidth:'180px',margin:0}} value={o.payment_status||'Pending'} disabled={updatingOrder===o.id} onChange={e=>updatePaymentStatus(o.id,e.target.value)}><option>Pending</option><option>Paid</option><option>Failed</option><option>Refunded</option></select>{o.payment_method&&<small>Method: {o.payment_method==='mercadopago'?'Mercado Pago':o.payment_method}</small>}{o.paid_at&&<small>Paid at: {new Date(o.paid_at).toLocaleString()}</small>}</div><div style={s.stats}><div><small>Subtotal</small><b>{money(o.subtotal,o.currency)}</b></div><div><small>Shipping</small><b>{money(o.shipping,o.currency)}</b></div><div><small>Tax / Duty</small><b>{money(o.tax,o.currency)}</b></div></div><h4>Products</h4>{itemsFor(o.id).length?itemsFor(o.id).map((it,idx)=><div key={it.id||idx} style={s.orderItem}><span>{it.product_name||it.product_id||'Product'}{it.variant_size||it.variant_color?` — ${[it.variant_size,it.variant_color].filter(Boolean).join(' / ')}`:''} · Qty {it.quantity}</span><b>{money(Number(it.unit_price||0)*Number(it.quantity||0),o.currency)}</b></div>):<p>No order items found.</p>}<div style={s.statusRow}><label>Order Status</label><select style={{...s.input,maxWidth:'240px',margin:0}} value={o.status||'Pending'} disabled={updatingOrder===o.id} onChange={e=>updateOrderStatus(o.id,e.target.value)}>{ORDER_STATUSES.map(v=><option key={v}>{v}</option>)}</select><button type="button" style={s.button} disabled={updatingOrder===o.id || o.status==='Confirmed'} onClick={()=>updateOrderStatus(o.id,'Confirmed')}>CONFIRM ORDER</button><button type="button" style={s.delete} disabled={updatingOrder===o.id || o.status==='Cancelled'} onClick={()=>{if(window.confirm('Cancel this customer order?'))updateOrderStatus(o.id,'Cancelled');}}>CANCEL ORDER</button>{updatingOrder===o.id&&<small>Updating…</small>}</div>
        <div style={s.trackingBox}>
          <h4 style={{margin:'4px 0 12px',color:'#172554'}}>Shipment & Tracking Details</h4>
          <div style={s.trackingGrid}>
            <div><label>Courier Name</label><input style={s.input} placeholder="DHL, FedEx, UPS..." value={o.courier_name||''} onChange={e=>changeOrderField(o.id,'courier_name',e.target.value)}/></div>
            <div><label>Tracking Number</label><input style={s.input} placeholder="Enter tracking number" value={o.tracking_number||''} onChange={e=>changeOrderField(o.id,'tracking_number',e.target.value)}/></div>
            <div style={{gridColumn:'1 / -1'}}><label>Tracking URL</label><input style={s.input} type="url" placeholder="https://courier-tracking-page..." value={o.tracking_url||''} onChange={e=>changeOrderField(o.id,'tracking_url',e.target.value)}/></div>
            <div><label>Dispatch Date</label><input style={s.input} type="datetime-local" value={o.shipped_at?new Date(o.shipped_at).toISOString().slice(0,16):''} onChange={e=>changeOrderField(o.id,'shipped_at',e.target.value?new Date(e.target.value).toISOString():null)}/></div>
          </div>
          <button type="button" style={s.button} disabled={savingTracking===o.id} onClick={()=>saveTracking(o)}>{savingTracking===o.id?'SAVING...':'SAVE TRACKING DETAILS'}</button>
          {o.tracking_number&&o.tracking_url&&<a href={o.tracking_url} target="_blank" rel="noreferrer" style={{marginLeft:12,color:'#0049B7',fontWeight:700}}>OPEN TRACKING PAGE ↗</a>}
        </div>
      </article>)}
    </section>}
    {activeTab==='shipping'&&<>
      <section style={s.card}><h2>{shippingForm.id?'Edit Shipping Rate':'Add Country Shipping Rate'}</h2>
        <form onSubmit={saveShippingRate}>
          <label>Select Country *</label>
          <select style={s.input} value={shippingForm.country_code} onChange={e=>selectShippingCountry(e.target.value)} required>
            <option value="">Choose a country...</option>
            {COUNTRY_OPTIONS.map(country=><option key={country.code} value={country.code}>{country.name} ({country.code})</option>)}
          </select>
          <label>Country Code *</label>
          <input style={s.input} value={shippingForm.country_code} readOnly required placeholder="Auto-filled from country" />
          <label>Country Name *</label>
          <input style={s.input} value={shippingForm.country_name} readOnly required placeholder="Auto-filled from country" />
          <label>Currency Code *</label>
          <select style={s.input} value={shippingForm.currency} onChange={e=>setShippingForm({...shippingForm,currency:e.target.value})} required>
            {CURRENCY_OPTIONS.map(currency=><option key={currency.code} value={currency.code}>{currency.code} — {currency.name}</option>)}
          </select>
          <label>Shipping Charge ({shippingForm.currency})</label><div style={s.currencyInputWrap}><span style={s.currencyPrefix}>{currencySymbol(shippingForm.currency)}</span><input style={{...s.input,margin:0,paddingLeft:48}} type="number" min="0" step="0.01" value={shippingForm.shipping_charge} onChange={e=>setShippingForm({...shippingForm,shipping_charge:e.target.value})} required /></div>
          <label>Free Shipping Minimum ({shippingForm.currency}; leave blank to disable)</label><div style={s.currencyInputWrap}><span style={s.currencyPrefix}>{currencySymbol(shippingForm.currency)}</span><input style={{...s.input,margin:0,paddingLeft:48}} type="number" min="0" step="0.01" value={shippingForm.free_shipping_minimum} onChange={e=>setShippingForm({...shippingForm,free_shipping_minimum:e.target.value})} /></div>
          <label>Import Duty Percentage (%)</label><input style={s.input} type="number" min="0" max="100" step="0.01" value={shippingForm.duty_percent} onChange={e=>setShippingForm({...shippingForm,duty_percent:e.target.value})} />
          <label><input type="checkbox" checked={shippingForm.active} onChange={e=>setShippingForm({...shippingForm,active:e.target.checked})}/> Active for customers</label>
          <p><button type="submit" disabled={shippingSaving} style={s.button}>{shippingSaving?'SAVING...':shippingForm.id?'UPDATE SHIPPING RATE':'SAVE SHIPPING RATE'}</button><button type="button" style={s.secondary} onClick={()=>setShippingForm({id:'',country_code:'',country_name:'',currency:'USD',shipping_charge:'0',free_shipping_minimum:'',duty_percent:'0',active:true})}>CLEAR FORM</button></p>
        </form>
        {shippingMessage&&<p style={s.notice}>{shippingMessage}</p>}
      </section>
      <section style={s.card}><div style={s.sectionHead}><h2>Country Shipping Rates ({shippingRates.length})</h2><button type="button" style={s.secondary} onClick={loadShippingRates}>REFRESH</button></div>
        {shippingRates.length===0?<p>No country rates added yet. Add rates only after the client confirms actual charges.</p>:shippingRates.map(rate=><article key={rate.id} style={s.product}><div style={{flex:1}}><b>{rate.country_name} ({rate.country_code})</b><p>{rate.currency} {rate.shipping_charge} · Free shipping from: {rate.free_shipping_minimum??'Disabled'} · Duty: {rate.duty_percent}%</p><small>{rate.active?'Active':'Inactive'}</small></div><button type="button" style={s.secondary} onClick={()=>editShippingRate(rate)}>EDIT</button><button type="button" style={s.delete} onClick={()=>deleteShippingRate(rate.id)}>DELETE</button></article>)}
      </section>
    </>}
    {activeTab==='customers'&&<section style={s.card}><div style={s.sectionHead}><h2>Customers ({customers.length})</h2><button style={s.secondary} onClick={loadOrders}>REFRESH</button></div>{customers.length===0?<p>No customers with orders yet.</p>:customers.map((c,i)=><article key={`${c.email}-${i}`} style={s.product}><div style={{flex:1}}><b>{c.email}</b><p>{c.country} · {c.orders} order(s) · Last order: {c.lastOrder?new Date(c.lastOrder).toLocaleDateString():'—'}</p></div><b>{money(c.total,'USD')}</b></article>)}</section>}
    {activeTab==='products'&&<>
      <section style={s.card}>
        <h2 style={{marginTop:0}}>Bulk Product Upload</h2>
        <p style={{color:'#64748b',fontSize:'13px',lineHeight:1.5}}>पहले Product Images का Folder चुनें, फिर Products की CSV फाइल चुनें। इसके बाद नीचे <b>START UPLOAD</b> दबाएँ। CSV में <b>name</b> और <b>price</b> जरूरी हैं। Image filenames SKU या Product Name से match होने चाहिए। पहले से मौजूद SKU वाले Products सुरक्षा के लिए Skip होंगे; पुराने Products overwrite नहीं होंगे।</p>
        <div style={{display:'grid',gap:'14px'}}>
          <label style={{display:'grid',gap:'7px',color:'#334155',fontSize:'13px',fontWeight:700}}>1. SELECT PRODUCT IMAGES FOLDER
            <input style={s.input} type="file" multiple accept="image/*" webkitdirectory="" directory="" disabled={bulkBusy} onChange={e=>{const files=Array.from(e.target.files||[]).filter(file=>file.type.startsWith('image/'));setBulkImageFiles(files);setBulkProgress(files.length?`${files.length} image file(s) selected.`:'No images selected.');}} />
          </label>
          <p style={{margin:0,fontSize:'12px',color:'#64748b'}}>{bulkImageFiles.length?`${bulkImageFiles.length} image(s) selected`:'No image folder selected. You may use public image URLs in CSV instead.'}</p>
          <label style={{display:'grid',gap:'7px',color:'#334155',fontSize:'13px',fontWeight:700}}>2. SELECT CSV FILE
            <input style={s.input} type="file" accept=".csv,text/csv" disabled={bulkBusy} onChange={e=>{setBulkCsvFile(e.target.files?.[0]||null);setBulkProgress(e.target.files?.[0]?`CSV selected: ${e.target.files[0].name}`:'No CSV selected.');}} />
          </label>
          {bulkCsvFile&&<p style={{margin:0,fontSize:'12px',color:'#64748b'}}>Selected CSV: {bulkCsvFile.name}</p>}
          <button type="button" disabled={bulkBusy||!bulkCsvFile} style={{...s.button,width:'100%',opacity:(bulkBusy||!bulkCsvFile)?0.55:1,cursor:(bulkBusy||!bulkCsvFile)?'not-allowed':'pointer'}} onClick={()=>handleBulkCsv(bulkCsvFile,bulkImageFiles)}>{bulkBusy?'UPLOADING PRODUCTS...':'START UPLOAD'}</button>
        </div>
        {bulkBusy&&<p style={{color:'#174a8b',fontSize:'13px'}}>{bulkProgress}</p>}
        {!bulkBusy&&bulkProgress&&<p style={{color:'#475569',fontSize:'13px',whiteSpace:'pre-wrap'}}>{bulkProgress}</p>}
        <p style={{fontSize:'12px',color:'#9a6b22',marginBottom:0}}>Translation uses the MyMemory free service. It may limit requests or leave some language fields blank; original English product data is still saved. Images must be named with the matching Product SKU or Product Name (for example GMX-001.jpg or Brass-Diya.jpg).</p>
      </section>
      <section style={{...s.card,padding:'clamp(16px,2.5vw,28px)'}}>
        <div style={{marginBottom:'20px',paddingBottom:'15px',borderBottom:'1px solid #e8edf4'}}><div style={{fontSize:'12px',fontWeight:800,letterSpacing:'1.4px',color:'#b18435'}}>PRODUCT LISTING</div><h2 style={{margin:'6px 0 4px',fontSize:'22px',color:'#14213d'}}>{form.id?'Edit Product':'Create New Product'}</h2><p style={{margin:0,color:'#64748b',fontSize:'14px'}}>Add clear product photos and complete the details below.</p></div>
        <form onSubmit={saveProduct}>
          <div style={s.marketPhotoPanel}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'10px',flexWrap:'wrap'}}><div><h3 style={{margin:'0 0 5px',fontSize:'17px',color:'#172033'}}>Product Photos</h3><p style={{margin:0,fontSize:'13px',color:'#64748b'}}>Add clear product photos. The first saved photo is used as the main product image.</p></div><span style={s.photoCount}>{(form.images?.length||0)+photos.length} photos</span></div>
            <label style={s.photoUploadBox}><span style={s.photoUploadIcon}>＋</span><strong style={{fontSize:'15px',color:'#174a8b'}}>Add Photos</strong><span style={{fontSize:'12px',color:'#64748b'}}>Choose images from your device</span><input type="file" accept="image/*" multiple style={{display:'none'}} onChange={e=>{selectProductPhotos(e.target.files);e.target.value='';}}/></label>
            {(form.images?.length>0||photoPreviews.length>0)&&<div style={s.marketPhotoGrid}>
              {(form.images||[]).map((url,i)=><div key={`saved-${url}-${i}`} style={s.marketPhotoTile}><img src={url} alt={`Saved product ${i+1}`} style={s.marketPhotoImage}/>{i===0&&<span style={s.mainPhotoTag}>MAIN PHOTO</span>}{i!==0&&<button type="button" style={s.photoAction} onClick={()=>setForm(prev=>{const next=[...prev.images];const [chosen]=next.splice(i,1);next.unshift(chosen);return {...prev,images:next,image:next[0]||''};})}>Set as main</button>}<button type="button" style={s.photoRemove} onClick={()=>setForm(prev=>{const next=prev.images.filter((_,j)=>j!==i);return {...prev,images:next,image:next[0]||''};})}>Remove</button></div>)}
              {photoPreviews.map((item,i)=><div key={`${item.file.name}-${i}`} style={s.marketPhotoTile}><img src={item.url} alt={`New product ${i+1}`} style={s.marketPhotoImage}/><span style={s.newPhotoTag}>NEW PHOTO</span><button type="button" style={s.photoRemove} onClick={()=>setPhotos(prev=>prev.filter((_,j)=>j!==i))}>Remove</button></div>)}
            </div>}
            <p style={{margin:'12px 0 0',fontSize:'12px',color:'#64748b'}}>Tip: Use front, back, close-up and detail photos to help customers understand the product.</p>
          </div>
          <div style={s.formSection}><h3 style={s.formSectionTitle}>Basic Information</h3>
            <label style={s.marketLabel}>Product Name <span>*</span><input style={s.marketInput} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Enter product name" required/></label>
            <label style={s.marketLabel}>SKU<input style={s.marketInput} value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})} placeholder="Enter SKU (optional)"/></label>
            <div style={s.marketTwoCol}><label style={s.marketLabel}>Category<select style={s.marketInput} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c} value={c}>{c}</option>)}</select></label><label style={s.marketLabel}>Subcategory<input style={s.marketInput} value={form.subcategory} onChange={e=>setForm({...form,subcategory:e.target.value})} placeholder="Enter subcategory"/></label></div>
            <label style={s.marketLabel}>Description<textarea style={{...s.marketInput,minHeight:'110px',resize:'vertical'}} rows="4" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Describe the product, features and details..."/></label>
          </div>
          <details style={{...s.formSection,border:'1px solid #e8edf4',borderRadius:'10px',padding:'14px'}}>
            <summary style={{cursor:'pointer',fontWeight:800,color:'#172033'}}>🌐 Product translations — enter each language manually</summary>
            <p style={{fontSize:'13px',color:'#64748b',lineHeight:1.5}}>Translations are saved with this product in Supabase. Add translated name, category, subcategory and description for each language. Empty fields fall back to the original English text.</p>
            {LANGUAGE_OPTIONS.filter(option=>option.value!=='English').map(option=>{
              const entry=form.translations?.[option.value]||{};
              const update=(key,value)=>setForm(prev=>({...prev,translations:{...(prev.translations||{}),[option.value]:{...(prev.translations?.[option.value]||{}),[key]:value}}}));
              return <div key={option.value} style={{padding:'13px 0',borderTop:'1px solid #e8edf4'}}>
                <h4 style={{margin:'0 0 9px',fontSize:'14px'}}>{option.label} ({option.code})</h4>
                <label style={s.marketLabel}>Product Name<input style={s.marketInput} dir={option.dir} value={entry.name||''} onChange={e=>update('name',e.target.value)} placeholder={`Product name in ${option.label}`}/></label>
                <label style={s.marketLabel}>Category<input style={s.marketInput} dir={option.dir} value={entry.category||''} onChange={e=>update('category',e.target.value)} placeholder={`Category in ${option.label}`}/></label>
                <label style={s.marketLabel}>Subcategory<input style={s.marketInput} dir={option.dir} value={entry.subcategory||''} onChange={e=>update('subcategory',e.target.value)} placeholder={`Subcategory in ${option.label}`}/></label>
                <label style={s.marketLabel}>Description<textarea rows="3" style={{...s.marketInput,minHeight:'75px',resize:'vertical'}} dir={option.dir} value={entry.description||''} onChange={e=>update('description',e.target.value)} placeholder={`Description in ${option.label}`}/></label>
              </div>;
            })}
          </details>
          <div style={s.formSection}><h3 style={s.formSectionTitle}>Price & Inventory</h3><div style={s.marketTwoCol}><label style={s.marketLabel}>Price (USD) <span>*</span><input style={s.marketInput} type="number" min="0" step="0.01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})} placeholder="0.00" required/></label><label style={s.marketLabel}>Stock<input style={s.marketInput} type="number" min="0" value={form.stock} onChange={e=>setForm({...form,stock:e.target.value})} placeholder="0"/></label></div></div>
          <div style={s.formSection}><h3 style={s.formSectionTitle}>Product Details</h3><div style={s.marketTwoCol}><label style={s.marketLabel}>Material<input style={s.marketInput} value={form.material} onChange={e=>setForm({...form,material:e.target.value})} placeholder="e.g. Cotton, Silk, Brass"/></label><label style={s.marketLabel}>Origin<input style={s.marketInput} value={form.origin} onChange={e=>setForm({...form,origin:e.target.value})} placeholder="Country of origin"/></label><label style={s.marketLabel}>Rating<input style={s.marketInput} type="number" min="0" max="5" step="0.1" value={form.rating} onChange={e=>setForm({...form,rating:e.target.value})} placeholder="0 to 5"/></label><label style={s.marketLabel}>Reviews Count<input style={s.marketInput} type="number" min="0" value={form.reviews} onChange={e=>setForm({...form,reviews:e.target.value})} placeholder="0"/></label></div></div>
          <label style={s.activeListing}><input type="checkbox" checked={form.active} onChange={e=>setForm({...form,active:e.target.checked})}/> <span><strong>Show product on website</strong><small style={{display:'block',color:'#64748b',marginTop:'3px'}}>Customers can see this product when this option is enabled.</small></span></label>
          <div style={{display:'flex',gap:'10px',flexWrap:'wrap',marginTop:'20px'}}><button disabled={saving} style={{...s.button,margin:0,minWidth:'170px'}}>{saving?'SAVING...':form.id?'UPDATE PRODUCT':'PUBLISH PRODUCT'}</button><button type="button" style={{...s.secondary,margin:0}} onClick={()=>{setForm({...blank});setPhotos([]);setMessage('Form cleared.');}}>CLEAR FORM</button></div>
        </form>
      </section>
      {selectedProduct&&<section style={s.card}><h2>Size & Colour — {selectedProduct.name}</h2><button type="button" style={s.secondary} onClick={closeVariants}>CLOSE</button><form onSubmit={saveVariant}><label>Size (S, M, L, XL, XXL)</label><input style={s.input} value={variantForm.size} onChange={e=>setVariantForm({...variantForm,size:e.target.value})} required/><label>Colour</label><input style={s.input} placeholder="Black, White, Blue..." value={variantForm.color} onChange={e=>setVariantForm({...variantForm,color:e.target.value})} required/><label>Variant SKU</label><input style={s.input} value={variantForm.sku} onChange={e=>setVariantForm({...variantForm,sku:e.target.value})}/><label>Variant Stock</label><input style={s.input} type="number" min="0" value={variantForm.stock} onChange={e=>setVariantForm({...variantForm,stock:e.target.value})}/><label>Variant image (optional)</label><input style={s.input} type="file" accept="image/*" onChange={e=>setVariantPhoto(e.target.files?.[0]||null)}/><input style={s.input} type="url" placeholder="Or paste an image URL" value={variantForm.image_url} onChange={e=>setVariantForm({...variantForm,image_url:e.target.value})}/><button disabled={variantSaving} style={s.button} type="submit">{variantSaving?'SAVING...':'SAVE VARIANT'}</button></form>{variantMessage&&<p>{variantMessage}</p>}<h3>Saved Variants ({variants.length})</h3>{variants.length===0&&<p>No variants added yet.</p>}{variants.map(v=><article key={v.id} style={s.product}>{v.image_url&&<img src={v.image_url} alt={`${v.color} ${v.size}`} style={s.image}/>}<div style={{flex:1}}><b>Size: {v.size} | Colour: {v.color}</b><p>SKU: {v.sku||'Not set'} · Stock: {v.stock}</p><small>{v.active?'Active':'Hidden'}</small></div><button type="button" style={s.delete} onClick={()=>deleteVariant(v.id)}>DELETE</button></article>)}</section>}
      <section style={s.card}>
        <div style={s.sectionHead}>
          <div><div style={{fontSize:'12px',fontWeight:800,letterSpacing:'1.5px',color:'#b18435'}}>CATALOGUE MANAGEMENT</div><h2 style={{margin:'5px 0'}}>Manage Products</h2><p style={{margin:'4px 0',color:'#64748b',fontSize:'13px'}}>Browse, filter and update products by collection.</p></div>
          <button type="button" style={s.secondary} onClick={loadProducts}>↻ REFRESH PRODUCTS</button>
        </div>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(145px,1fr))',gap:'10px',margin:'18px 0'}}>
          <button type="button" onClick={()=>setProductCategoryFilter('All Categories')} style={{textAlign:'left',padding:'13px 14px',borderRadius:'12px',border:productCategoryFilter==='All Categories'?'2px solid #174a8b':'1px solid #dce4ef',background:productCategoryFilter==='All Categories'?'#eef4ff':'#fbfcfe',cursor:'pointer',color:'#172033'}}>
            <small style={{display:'block',color:'#64748b',fontWeight:700}}>ALL COLLECTIONS</small><strong style={{fontSize:'22px'}}>{products.length}</strong><small style={{display:'block',color:'#64748b'}}>Products</small>
          </button>
          {categories.map(category=><button key={category} type="button" onClick={()=>setProductCategoryFilter(category)} style={{textAlign:'left',padding:'13px 14px',borderRadius:'12px',border:productCategoryFilter===category?'2px solid #174a8b':'1px solid #dce4ef',background:productCategoryFilter===category?'#eef4ff':'#fbfcfe',cursor:'pointer',color:'#172033',minWidth:0}}>
            <small style={{display:'block',color:'#64748b',fontWeight:700,lineHeight:1.3,minHeight:'30px'}}>{category.toUpperCase()}</small><strong style={{fontSize:'22px'}}>{productCategoryCounts[category]||0}</strong><small style={{display:'block',color:'#64748b'}}>Products</small>
          </button>)}
        </div>
        <div style={{display:'grid',gridTemplateColumns:'minmax(0,2fr) minmax(180px,1fr)',gap:'12px',alignItems:'end',marginBottom:'12px'}}>
          <label style={{fontSize:'12px',fontWeight:800,color:'#475569'}}>SEARCH PRODUCTS<input style={s.input} value={productSearch} onChange={e=>setProductSearch(e.target.value)} placeholder="Search by product name, SKU or subcategory..."/></label>
          <label style={{fontSize:'12px',fontWeight:800,color:'#475569'}}>FILTER BY CATEGORY<select style={s.input} value={productCategoryFilter} onChange={e=>setProductCategoryFilter(e.target.value)}><option>All Categories</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',gap:'10px',flexWrap:'wrap',padding:'10px 12px',background:'#f5f8fc',borderRadius:'10px',color:'#475569',fontSize:'13px'}}>
          <strong>{filteredProducts.length} product(s) shown</strong><span>{productCategoryFilter==='All Categories'?'All categories':productCategoryFilter}</span>
          {(productCategoryFilter!=='All Categories'||productSearch)&&<button type="button" style={{...s.secondary,margin:0,padding:'6px 10px'}} onClick={()=>{setProductCategoryFilter('All Categories');setProductSearch('');}}>CLEAR FILTERS</button>}
        </div>
        {filteredProducts.length===0?<p style={{padding:'24px',textAlign:'center',color:'#64748b'}}>No products found. Try another category or search term.</p>:filteredProducts.map(p=><article key={p.id} style={{...s.product,padding:'15px 0',alignItems:'center'}}>
          {(p.image||p.images?.[0])&&<img src={p.image||p.images[0]} alt={p.name} style={{...s.image,width:'76px',height:'76px',borderRadius:'10px'}}/>}
          <div style={{flex:'1 1 220px',minWidth:0}}><b style={{display:'block',fontSize:'15px',color:'#14213d'}}>{p.name}</b><p style={{margin:'5px 0',fontSize:'13px',color:'#475569'}}>{collectionForProduct(p)} · {money(p.price,'USD')}</p><small style={{color:'#64748b'}}>SKU: {p.sku||'Not set'} · {p.active?'Active on website':'Archived / Hidden'} · {(Array.isArray(p.images)?p.images.length:(p.image?1:0))} image(s)</small></div>
          <div style={{display:'flex',gap:'6px',flexWrap:'wrap',alignItems:'center'}}>{needsVariants(p)&&<button type="button" style={s.secondary} onClick={()=>openVariants(p)}>SIZE & COLOUR</button>}<button type="button" style={s.secondary} onClick={()=>editProduct(p)}>EDIT</button><button type="button" style={s.secondary} onClick={()=>toggleProductArchive(p)}>{p.active===false?'RESTORE':'ARCHIVE / HIDE'}</button><button type="button" style={s.delete} onClick={()=>deleteProduct(p.id)}>DELETE</button></div>
        </article>)}
      </section>
    </>}
    <footer style={s.footer}><span>GMX FASHION INDIA · ADMIN CONSOLE</span><span>Secure management workspace</span></footer>
    </div>
  </main></>;
}

const s={
  desktopShell:{display:'grid',gridTemplateColumns:'250px minmax(0,1fr)',minHeight:'100vh',background:'#f4f6fa',fontFamily:'Inter, Arial, sans-serif',color:'#172033'},
  sidebar:{position:'sticky',top:0,height:'100vh',boxSizing:'border-box',padding:'26px 18px',background:'#101c32',color:'#fff',display:'flex',flexDirection:'column',gap:'9px'},
  brandMark:{fontSize:'25px',fontWeight:900,letterSpacing:'1px',padding:'5px 12px 28px',color:'#fff'},
  sideCaption:{fontSize:'10px',fontWeight:800,letterSpacing:'1.8px',color:'#8392aa',padding:'0 13px 10px'},
  sideButton:{display:'flex',alignItems:'center',gap:13,width:'100%',textAlign:'left',padding:'13px 14px',border:0,borderRadius:10,background:'transparent',color:'#c7d1e0',fontSize:14,fontWeight:650,cursor:'pointer'},
  sideActive:{display:'flex',alignItems:'center',gap:13,width:'100%',textAlign:'left',padding:'13px 14px',border:0,borderRadius:10,background:'#25466f',color:'#fff',fontSize:14,fontWeight:750,cursor:'pointer',boxShadow:'inset 3px 0 #d6ad61'},
  sideIcon:{width:20,textAlign:'center',fontSize:18},
  sideBottom:{marginTop:'auto',padding:'18px 12px 4px',borderTop:'1px solid #293850',display:'grid',gap:12,fontSize:10,letterSpacing:1,color:'#8fa0b7'},
  sideLogout:{border:0,background:'transparent',color:'#fff',textAlign:'left',padding:0,fontSize:13,cursor:'pointer'},
  workspace:{minWidth:0,padding:'28px clamp(18px,3vw,42px)',boxSizing:'border-box'},
  topbar:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:15,flexWrap:'wrap',padding:'5px 0 22px',borderBottom:'1px solid #e2e8f0'},
  eyebrow:{fontSize:10,fontWeight:800,letterSpacing:1.7,color:'#a17b39'},
  topbarRight:{display:'flex',alignItems:'center',gap:10},
  adminPill:{fontSize:12,fontWeight:700,color:'#246044',background:'#e7f5ed',padding:'9px 13px',borderRadius:30},
  mobileNav:{display:'none'},
  toast:{position:'fixed',zIndex:10001,top:'50%',left:'50%',transform:'translate(-50%,-50%)',display:'flex',alignItems:'center',gap:11,padding:'15px 22px',borderRadius:14,background:'#142d25',color:'#fff',fontSize:14,fontWeight:700,boxShadow:'0 18px 55px rgba(15,23,42,.28)',maxWidth:'min(90vw,420px)',animation:'gmxToastIn .2s ease-out'},
  toastError:{background:'#7f1d1d'},
  toastCheck:{display:'grid',placeItems:'center',width:24,height:24,borderRadius:'50%',background:'#2c8a5b',color:'#fff',fontWeight:900},
  modalBackdrop:{position:'fixed',inset:0,zIndex:10000,background:'rgba(15,23,42,.52)',display:'grid',placeItems:'center',padding:18,backdropFilter:'blur(3px)'},
  confirmModal:{width:'min(100%,430px)',boxSizing:'border-box',background:'#fff',padding:26,borderRadius:18,boxShadow:'0 24px 70px rgba(0,0,0,.25)',textAlign:'left'},
  confirmIcon:{width:38,height:38,borderRadius:'50%',display:'grid',placeItems:'center',background:'#fff1f2',color:'#be123c',fontSize:20,fontWeight:900,marginBottom:16},
  cancelButton:{padding:'10px 18px',border:'1px solid #d5dce7',borderRadius:9,background:'#fff',color:'#334155',fontWeight:700,cursor:'pointer'},
  confirmDelete:{padding:'10px 18px',border:0,borderRadius:9,background:'#c62828',color:'#fff',fontWeight:750,cursor:'pointer'},
  page:{maxWidth:'1320px',margin:'12px auto',padding:'clamp(12px,2.2vw,24px)',fontFamily:'Inter, Arial, sans-serif',color:'#172033',background:'#f5f7fb',minHeight:'100vh',boxSizing:'border-box',transition:'all .2s ease'},
  header:{display:'flex',justifyContent:'flex-start',alignItems:'center',flexWrap:'wrap',gap:'12px',padding:'clamp(14px,2.2vw,22px) clamp(16px,2.5vw,26px)',background:'linear-gradient(125deg,#102b52 0%,#174a8b 58%,#d9a441 160%)',color:'#fff',border:'1px solid #173e70',borderRadius:'20px',boxShadow:'0 12px 30px rgba(15,23,42,.12)'},
  nav:{display:'flex',gap:'8px',flexWrap:'wrap',margin:'12px 0',padding:'8px',background:'#e8edf5',border:'1px solid #d9e1ed',borderRadius:'16px'},
  tab:{background:'transparent',color:'#334155',padding:'10px 15px',border:0,borderRadius:'10px',cursor:'pointer',fontWeight:700,transition:'background .18s ease,color .18s ease'},
  activeTab:{background:'#123b75',color:'#fff',padding:'10px 15px',border:0,borderRadius:'10px',cursor:'pointer',fontWeight:700,boxShadow:'0 4px 12px rgba(18,59,117,.18)',transition:'background .18s ease,color .18s ease'},
  card:{background:'#fff',padding:'clamp(16px,2.2vw,25px)',margin:'14px 0',border:'1px solid #e1e7f0',borderRadius:'16px',boxShadow:'0 8px 22px rgba(15,23,42,.045)',transition:'box-shadow .2s ease, transform .2s ease'},
  input:{display:'block',width:'100%',boxSizing:'border-box',padding:'13px 14px',margin:'7px 0 15px',border:'1px solid #cbd5e1',borderRadius:'10px',background:'#fbfdff',color:'#0f172a',outlineColor:'#2563eb',transition:'border-color .18s ease, box-shadow .18s ease'},
  button:{background:'#174a8b',color:'#fff',padding:'12px 20px',border:0,borderRadius:'11px',cursor:'pointer',margin:'5px',fontWeight:700,boxShadow:'0 5px 14px rgba(23,74,139,.16)',transition:'transform .18s ease, box-shadow .18s ease, background .18s ease'},
  secondary:{background:'#edf2f8',color:'#1e3a5f',padding:'10px 15px',border:0,borderRadius:'10px',cursor:'pointer',margin:'5px',fontWeight:700,transition:'background .18s ease, transform .18s ease'},
  delete:{background:'#b42318',color:'#fff',padding:'10px 15px',border:0,borderRadius:'20px',cursor:'pointer',margin:'5px'},
  deleteSmall:{background:'#b42318',color:'#fff',padding:'6px 9px',border:0,borderRadius:'14px',cursor:'pointer',fontSize:'11px',marginTop:'5px'},
  product:{display:'flex',alignItems:'center',gap:'12px',flexWrap:'wrap',borderBottom:'1px solid #e8edf4',padding:'16px 0'},
  image:{width:'65px',height:'65px',objectFit:'cover',borderRadius:'6px'},
  galleryImage:{width:'100%',height:'90px',objectFit:'cover',borderRadius:'6px'},
  imageGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(110px,1fr))',gap:'10px',margin:'10px 0 18px'},
  imageTile:{border:'1px solid #ddd',borderRadius:'8px',padding:'7px',display:'flex',flexDirection:'column',gap:'4px'},
  marketPhotoPanel:{background:'#f8fafc',border:'1px solid #e2e8f0',borderRadius:'15px',padding:'16px',marginBottom:'20px'},
  photoCount:{fontSize:'12px',fontWeight:800,color:'#174a8b',background:'#eaf1ff',padding:'7px 10px',borderRadius:'20px'},
  photoUploadBox:{marginTop:'15px',minHeight:'135px',border:'2px dashed #9bb6db',borderRadius:'13px',background:'#fff',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'6px',cursor:'pointer',textAlign:'center'},
  photoUploadIcon:{width:'38px',height:'38px',borderRadius:'50%',background:'#eaf1ff',color:'#174a8b',fontSize:'28px',lineHeight:'36px',fontWeight:400},
  marketPhotoGrid:{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(112px,1fr))',gap:'10px',marginTop:'14px'},
  marketPhotoTile:{minWidth:0,border:'1px solid #dbe3ee',background:'#fff',borderRadius:'11px',padding:'7px',display:'flex',flexDirection:'column',gap:'6px'},
  marketPhotoImage:{width:'100%',height:'112px',objectFit:'cover',borderRadius:'7px',background:'#f1f5f9'},
  mainPhotoTag:{fontSize:'10px',fontWeight:800,color:'#166534',background:'#dcfce7',padding:'4px 6px',borderRadius:'5px',textAlign:'center'},
  newPhotoTag:{fontSize:'10px',fontWeight:800,color:'#174a8b',background:'#eaf1ff',padding:'4px 6px',borderRadius:'5px',textAlign:'center'},
  photoAction:{border:0,background:'#edf2f8',color:'#174a8b',borderRadius:'6px',padding:'6px',fontSize:'11px',fontWeight:700,cursor:'pointer'},
  photoRemove:{border:0,background:'#fff1f2',color:'#b42318',borderRadius:'6px',padding:'6px',fontSize:'11px',fontWeight:700,cursor:'pointer'},
  formSection:{padding:'17px 0',borderBottom:'1px solid #edf1f6'},
  formSectionTitle:{margin:'0 0 14px',fontSize:'16px',color:'#172033'},
  marketLabel:{display:'block',fontSize:'14px',fontWeight:700,color:'#334155',margin:'0 0 14px'},
  marketInput:{display:'block',width:'100%',boxSizing:'border-box',padding:'14px 14px',marginTop:'7px',border:'1px solid #cbd5e1',borderRadius:'10px',background:'#fff',color:'#0f172a',fontSize:'15px',fontWeight:400,outlineColor:'#2563eb'},
  marketTwoCol:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,230px),1fr))',gap:'12px'},
  activeListing:{display:'flex',alignItems:'flex-start',gap:'10px',padding:'15px',marginTop:'18px',border:'1px solid #dbe4f0',borderRadius:'11px',background:'#f8fafc',fontSize:'14px',color:'#172033'},

  sectionHead:{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px',flexWrap:'wrap'},
  stats:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:'12px',margin:'14px 0'},
  stat:{background:'linear-gradient(145deg,#f8fafc,#eef3fa)',padding:'16px',border:'1px solid #e5ebf4',borderRadius:'13px'},
  order:{border:'1px solid #dbe4f0',borderRadius:'16px',padding:'clamp(14px,2vw,22px)',margin:'16px 0',background:'#fff',boxShadow:'0 5px 16px rgba(15,23,42,.035)'},
  orderItem:{display:'flex',justifyContent:'space-between',gap:'12px',padding:'8px 0',borderBottom:'1px solid #eee',flexWrap:'wrap'},
  statusRow:{display:'flex',alignItems:'center',gap:'12px',flexWrap:'wrap',marginTop:'12px'},
  notice: {
  background: '#eff6ff',
  color: '#1e40af',
  padding: '12px 15px',
  borderRadius: '10px',
  border: '1px solid #bfdbfe'
},
trackingBox: {
  marginTop: '18px',
  padding: '16px',
  border: '1px solid #dbeafe',
  borderRadius: '14px',
  background: '#f8fbff'
},
trackingGrid: {
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
  gap: '8px 14px'
}
};
