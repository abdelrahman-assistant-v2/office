/* seed.js — demo data */
function dISO(offset){
  const x = new Date();
  x.setHours(12,0,0,0);
  x.setDate(x.getDate() + offset);
  return x.toISOString().slice(0,10);
}
function tISO(hoursAgo){
  const x = new Date(Date.now() - hoursAgo*3600*1000);
  return x.toISOString();
}
function seedState(){
  const rooms = [
    {id:'r-reception', name:'الاستقبال', nameEn:'Reception', color:'#6b7280', icon:'inbox', kind:'reception'},
    {id:'r-cavlen', name:'كافلن', nameEn:'Cavlen', color:'#3b6ea5', icon:'layers'},
    {id:'r-freelance', name:'فري لانس', nameEn:'Freelance', color:'#b06a3c', icon:'briefcase'},
    {id:'r-marketos', name:'MarketOS', nameEn:'MarketOS', color:'#6355b8', icon:'sparkle'},
    {id:'r-portfolio', name:'Portfolio Hub', nameEn:'Portfolio Hub', color:'#2f7a5f', icon:'layout'}
  ];
  const roles = [
    {name:'إدارة', nameEn:'Management'},
    {name:'عمليات', nameEn:'Operations'},
    {name:'إنتاج / تسليم', nameEn:'Production / Delivery'},
    {name:'ماركتنج ومبيعات', nameEn:'Marketing & Sales'},
    {name:'خدمة عملاء', nameEn:'Customer service'}
  ];
  const people = [
    {id:'p-duda', name:'دودا', nameEn:'Duda', role:'إدارة', roleEn:'Management', roomId:'r-reception', status:'available', isOwner:true,
      resp:['القرارات النهائية على التسليمات','مراجعة الأسعار والعروض','متابعة الحسابات والدفع'],
      respEn:['Final call on deliveries','Pricing and offers review','Accounts and payments'],
      lastUpdate:tISO(2)},
    {id:'p-ahmed', name:'أحمد سامي', nameEn:'Ahmed Samy', role:'إدارة', roleEn:'Management', roomId:'r-cavlen', status:'busy',
      resp:['إدارة تسليمات كافلن','مراجعة نطاق كل سبرنت','تنسيق بين الواجهة والباك إند'],
      respEn:['Runs Cavlen deliveries','Scope review for each sprint','Coordinates front and back end'],
      lastUpdate:tISO(3)},
    {id:'p-menna', name:'منة الله فتحي', nameEn:'Menna Fathy', role:'إنتاج / تسليم', roleEn:'Production / Delivery', roomId:'r-cavlen', status:'available',
      resp:['واجهة كافلن (Vue/Nuxt)','تحسين السرعة والأداء','مراجعة الريسبونسيف'],
      respEn:['Cavlen front end (Vue/Nuxt)','Speed and performance','Responsive review'],
      lastUpdate:tISO(5)},
    {id:'p-karim', name:'كريم عبد الله', nameEn:'Karim Abdallah', role:'إنتاج / تسليم', roleEn:'Production / Delivery', roomId:'r-cavlen', status:'waiting',
      resp:['باك إند كافلن وSupabase','الصلاحيات والأمان','نسخ البيانات الاحتياطية'],
      respEn:['Cavlen backend and Supabase','Permissions and security','Backups'],
      lastUpdate:tISO(9)},
    {id:'p-salma', name:'سلمى يوسف', nameEn:'Salma Youssef', role:'إنتاج / تسليم', roleEn:'Production / Delivery', roomId:'r-freelance', status:'busy',
      resp:['تصميم لاندنجات العملاء','نسخ عربي وإنجليزي','مراجعة التصميم قبل التسليم'],
      respEn:['Client landing design','Arabic and English versions','Design review before delivery'],
      lastUpdate:tISO(1)},
    {id:'p-omar', name:'عمر خالد', nameEn:'Omar Khaled', role:'إنتاج / تسليم', roleEn:'Production / Delivery', roomId:'r-freelance', status:'waiting',
      resp:['تنفيذ المواقع على GitHub Pages','الريسبونسيف والسرعة','اختبار الروابط قبل التسليم'],
      respEn:['Builds sites on GitHub Pages','Responsive and speed','Link testing before delivery'],
      lastUpdate:tISO(4)},
    {id:'p-heba', name:'هبة منصور', nameEn:'Heba Mansour', role:'ماركتنج ومبيعات', roleEn:'Marketing & Sales', roomId:'r-marketos', status:'busy',
      resp:['خطة المحتوى الشهرية','جدولة المنشورات','مراجعة التقارير'],
      respEn:['Monthly content plan','Post scheduling','Report review'],
      lastUpdate:tISO(6)},
    {id:'p-youssef', name:'يوسف عادل', nameEn:'Youssef Adel', role:'ماركتنج ومبيعات', roleEn:'Marketing & Sales', roomId:'r-marketos', status:'available',
      resp:['متابعة عملاء التجربة','عروض الأسعار','ردود المبيعات'],
      respEn:['Trial customer follow-up','Price quotes','Sales replies'],
      lastUpdate:tISO(8)},
    {id:'p-nour', name:'نور الشريف', nameEn:'Nour ElSherif', role:'خدمة عملاء', roleEn:'Customer service', roomId:'r-portfolio', status:'waiting',
      resp:['ردود العملاء على البورتفوليو','تجميع الطلبات المتكررة','تسليم بيانات العملاء للتسويق'],
      respEn:['Portfolio customer replies','Collect repeated requests','Hand leads to marketing'],
      lastUpdate:tISO(11)},
    {id:'p-tarek', name:'طارق حسن', nameEn:'Tarek Hassan', role:'عمليات', roleEn:'Operations', roomId:'r-portfolio', status:'busy',
      resp:['تشغيل السيرفرات والنشر','مراجعة القوالب','متابعة الحسابات المربوطة'],
      respEn:['Servers and deploys','Template review','Connected accounts'],
      lastUpdate:tISO(7)}
  ];
  const T = function(o){ return o; };
  const tasks = [
    T({id:'t-1', title:'تسليم نسخة تجريبية للعميل', titleEn:'Ship the client demo build', roomId:'r-cavlen', assigneeId:'p-karim',
      due:dISO(-1), status:'review', needsOwner:true, output:'نسخة على اللينك + سكرينات 1440 و390',
      outputEn:'Build on the link + 1440 and 390 screenshots', createdAt:tISO(70),
      history:[
        {at:tISO(70), byId:'p-ahmed', type:'created', note:'', noteEn:''},
        {at:tISO(20), byId:'p-karim', type:'moved', from:'progress', to:'review', note:'النسخة اترفعت على لينك المعاينة، والسكرينات جوه الفولدر', noteEn:'Build is on the preview link, screenshots in the folder', nextOwnerId:'p-duda'}
      ]}),
    T({id:'t-2', title:'تحسين سرعة صفحة المهام', titleEn:'Speed up the tasks page', roomId:'r-cavlen', assigneeId:'p-menna',
      due:dISO(0), status:'progress', needsOwner:false, output:'الصفحة تفتح تحت 2 ثانية',
      outputEn:'Page loads under 2 seconds', createdAt:tISO(40),
      history:[{at:tISO(40), byId:'p-ahmed', type:'created', note:'', noteEn:''}]}),
    T({id:'t-3', title:'مراجعة شاشة التقارير', titleEn:'Review the reports screen', roomId:'r-cavlen', assigneeId:'p-ahmed',
      due:dISO(1), status:'new', needsOwner:false, output:'قايمة ملاحظات + قرار باللي يتنفذ',
      outputEn:'List of notes + a decision on what ships', createdAt:tISO(12),
      history:[{at:tISO(12), byId:'p-duda', type:'created', note:'', noteEn:''}]}),
    T({id:'t-4', title:'موقع St. Aldwyn\'s على GitHub', titleEn:'St. Aldwyn\'s site on GitHub', roomId:'r-freelance', assigneeId:'p-omar',
      due:dISO(0), status:'review', needsOwner:false, output:'لينك لايف + سكرينات من الموقع نفسه',
      outputEn:'Live link + screenshots from the live site', createdAt:tISO(30),
      history:[
        {at:tISO(30), byId:'p-salma', type:'created', note:'', noteEn:''},
        {at:tISO(6), byId:'p-omar', type:'moved', from:'progress', to:'review', note:'الموقع اتنشر على Pages واللينك شغال', noteEn:'Site deployed on Pages, link is live', nextOwnerId:'p-duda'}
      ]}),
    T({id:'t-5', title:'لاندنج عميل جديد — نسخة أولى', titleEn:'New client landing — first version', roomId:'r-freelance', assigneeId:'p-salma',
      due:dISO(2), status:'new', needsOwner:false, output:'نسخة أولى للمراجعة قبل التنفيذ',
      outputEn:'First version for review before build', createdAt:tISO(9),
      history:[{at:tISO(9), byId:'p-duda', type:'created', note:'', noteEn:''}]}),
    T({id:'t-6', title:'خطة محتوى ديسمبر', titleEn:'December content plan', roomId:'r-marketos', assigneeId:'p-heba',
      due:dISO(-2), status:'progress', needsOwner:false, output:'جدول شهر كامل + تقويم منشورات',
      outputEn:'Full month calendar + post schedule', createdAt:tISO(60),
      history:[{at:tISO(60), byId:'p-duda', type:'created', note:'', noteEn:''}]}),
    T({id:'t-7', title:'قرار أسعار الباقة السنوية', titleEn:'Yearly plan pricing decision', roomId:'r-marketos', assigneeId:'p-duda',
      due:dISO(1), status:'new', needsOwner:true, output:'قرار نهائي مكتوب + تحديث صفحة الأسعار',
      outputEn:'A written final decision + pricing page update', createdAt:tISO(15),
      history:[{at:tISO(15), byId:'p-youssef', type:'created', note:'', noteEn:''}]}),
    T({id:'t-8', title:'متابعة عملاء التجربة', titleEn:'Follow up trial customers', roomId:'r-marketos', assigneeId:'p-youssef',
      due:dISO(3), status:'new', needsOwner:false, output:'قايمة متابعة + مكالمات مسجلة',
      outputEn:'Follow-up list + logged calls', createdAt:tISO(11),
      history:[{at:tISO(11), byId:'p-heba', type:'created', note:'', noteEn:''}]}),
    T({id:'t-9', title:'رد على استفسارات العملاء المعلّقة', titleEn:'Reply to open customer questions', roomId:'r-portfolio', assigneeId:'p-nour',
      due:dISO(0), status:'progress', needsOwner:false, output:'كل استفسار عليه رد',
      outputEn:'Every question answered', createdAt:tISO(26),
      history:[{at:tISO(26), byId:'p-tarek', type:'created', note:'', noteEn:''}]}),
    T({id:'t-10', title:'مراجعة قوالب البورتفوليو', titleEn:'Review portfolio templates', roomId:'r-portfolio', assigneeId:'p-tarek',
      due:dISO(-1), status:'review', needsOwner:true, output:'قرار القوالب اللي تتشال',
      outputEn:'Decision on which templates go', createdAt:tISO(50),
      history:[
        {at:tISO(50), byId:'p-duda', type:'created', note:'', noteEn:''},
        {at:tISO(8), byId:'p-tarek', type:'moved', from:'progress', to:'review', note:'قايمة بـ4 قوالب مرشحة للحذف مع سبب لكل واحد', noteEn:'List of 4 templates to drop, with a reason each', nextOwnerId:'p-duda'}
      ]}),
    T({id:'t-11', title:'مراجعة تسليمات الأسبوع', titleEn:'Review this week\'s deliveries', roomId:'r-reception', assigneeId:'p-duda',
      due:dISO(1), status:'new', needsOwner:false, output:'قرار على كل تسليم مستني',
      outputEn:'A decision on each pending delivery', createdAt:tISO(5),
      history:[{at:tISO(5), byId:'p-duda', type:'created', note:'', noteEn:''}]}),
    T({id:'t-12', title:'تحديث قالب Axel', titleEn:'Update the Axel template', roomId:'r-portfolio', assigneeId:'p-tarek',
      due:dISO(-3), status:'done', needsOwner:false, output:'القالب محدّث ومنشور',
      outputEn:'Template updated and published', createdAt:tISO(96),
      history:[
        {at:tISO(96), byId:'p-duda', type:'created', note:'', noteEn:''},
        {at:tISO(72), byId:'p-tarek', type:'moved', from:'new', to:'progress', note:'', noteEn:'', nextOwnerId:'p-tarek'},
        {at:tISO(30), byId:'p-tarek', type:'moved', from:'progress', to:'done', note:'القالب اتنشر واللينك اتجرب على الموبايل', noteEn:'Template published, link tested on mobile', nextOwnerId:'p-tarek'}
      ]})
  ];
  return {version:1, isDemo:true, officeName:'مكتب دودا', officeNameEn:'Duda\'s office',
    rooms:rooms, roles:roles, people:people, tasks:tasks, createdAt:new Date().toISOString()};
}
