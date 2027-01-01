/* ===== School management (إدارة المدرسة) =====
   The school quality-system tools in one page: each tool below is a form, a list, a print sheet and an Excel file.
   Admin only; the storage checks the admin role again on every call. To add a tool or a field, add a line in TOOLS.
   Field: "key[*][:type]|English|العربية|choices". * = needed. Types: t text, l long text, d date, h time, n number,
   s choices, p staff member, c student, u link, m one item per line, r.TOOL.field = a record of another tool. */
(()=>{
if(!window.HOSTED)return;
const KEY="#qms",NAME="School management";
const ST={act:["active|Active|فعّال|g","stopped|Stopped|متوقف|x"],req:["waiting|Waiting|قيد الانتظار|y","approved|Approved|تمت الموافقة|g","refused|Not approved|لم تتم الموافقة|r"],
 task:["open|Open|مفتوح|y","doing|In progress|قيد التنفيذ|b","done|Done|منجز|g"],pub:["draft|Draft|مسودة|y","sent|Published|منشور|g","old|Archived|مؤرشف|x"],
 plan:["planned|Planned|مخطط|y","held|Done|تم التنفيذ|g","off|Cancelled|ملغى|x"],kase:["sent|Waiting for the reply|بانتظار الرد|y","replied|Replied|تم الرد|b","excused|Excuse accepted|عذر مقبول|g","action|Action taken|تم اتخاذ إجراء|r","closed|Closed without a reply|أغلقت دون رد|x"],
 find:["open|Open|مفتوحة|y","fixed|Fixed, to review|بانتظار المراجعة|b","closed|Closed|مغلقة|g"]};
const SCH="school:r.schools.n|School|المدرسة",STG="stage:r.stages.n|Stage|المرحلة",GRD="grade:g|Grade or class|الصف / الشعبة",SUB="subject:r.subjects.n|Subject|المادة",NOTE="note:l|Notes|ملاحظات",DATE="date*:d|Date|التاريخ",EMP="emp*:p|Staff member|الموظف",STU="stu*:c|Student|الطالب",FILE="file:u|File link|رابط الملف",YEAR="year:r.years.n|School year|العام الدراسي",TERM="term:r.terms.n|Term|الفصل الدراسي";
const ROLES="Teacher=معلم;Kindergarten teacher=معلمة رياض أطفال;Educational supervisor=مشرف تربوي;Student counsellor=موجه طلابي;Principal=قائد مدرسة;Vice principal=وكيل مدرسة";
const LV="Low=منخفض;Medium=متوسط;High=عالٍ",LV5="1=1;2=2;3=3;4=4;5=5",DAY="Sunday=الأحد;Monday=الاثنين;Tuesday=الثلاثاء;Wednesday=الأربعاء;Thursday=الخميس";
const WHO="Everyone=الجميع;Teachers=المعلمون;Administration=الإداريون;One stage=مرحلة محددة";
const N=(k,e,a,f,s,x)=>({k,e,a,f,s:s?ST[s]:null,...x});
const G=[
["School setup","إعدادات المدرسة","#4f8fd6",[
 N("schools","Schools","المدارس",["n*|School name|اسم المدرسة","complex|Complex|المجمع","gender:s|Section|القسم|Boys=بنين;Girls=بنات;Mixed=مشترك","head:p|Principal|قائد المدرسة","tel|Phone|الهاتف"],"act"),
 N("years","School years","الأعوام الدراسية",["n*|Year|العام","from:d|First day|البداية","to:d|Last day|النهاية"],"act"),
 N("terms","Terms","الفصول الدراسية",["n*|Term|الفصل",YEAR,"from:d|First day|البداية","to:d|Last day|النهاية"],"act"),
 N("stages","Stages","المراحل",["n*|Stage|المرحلة",SCH,"head:p|Person in charge|المسؤول"],"act",{seed:["Kindergarten · رياض الأطفال","Primary · الابتدائية","Middle · المتوسطة","Secondary · الثانوية"].map(n=>({n}))}),
 N("sections","Grades and classes","الصفوف والفصول",["grade*:g|Grade|الصف","n*|Class|الشعبة",STG,YEAR,"cap:n|Places|السعة","lead:p|Class teacher|رائد الفصل"],"act"),
 N("bells","Bell schedule","التوقيت الزمني للجدول",["n*|Period|الحصة",STG,"from*:h|Starts|من","to*:h|Ends|إلى"]),
 N("depts","Departments","الأقسام",["n*|Department|القسم",SCH,"head:p|Head of department|رئيس القسم"],"act"),
 N("lists","Qualifications, specialisations, nationalities, roles","المؤهلات والتخصصات والجنسيات والأدوار",["type*:s|List|القائمة|Qualification=مؤهل;Specialisation=تخصص;Nationality=جنسية;Role=دور","n*|Name|الاسم"]),
 N("goals","Strategic goals","الأهداف الاستراتيجية",["n*:l|Goal|الهدف","own:p|Owner|المسؤول","from:d|Start|البداية","to:d|End|النهاية"],"task"),
 N("subgoals","Sub-goals","الأهداف الفرعية",["goal*:r.goals.n|Strategic goal|الهدف الاستراتيجي","n*:l|Sub-goal|الهدف الفرعي","meas|How it is measured|مؤشر القياس","own:p|Owner|المسؤول"],"task"),
 N("committees","Committees","اللجان",["n*|Committee|اللجنة","chair:p|Chair|الرئيس","mem:m|Members (one per line)|الأعضاء","duty:l|Duties|المهام",YEAR],"act")]],
["Staff affairs","شؤون الموظفين","#3c6fa8",[
 {link:"#staff",e:"Staff data",a:"بيانات الموظفين"},{link:"#requests",e:"Leave, permissions and other requests",a:"الإجازات والاستئذان والطلبات"},
 N("jobs","Job descriptions","التوصيف الوظيفي",["n*|Job|الوظيفة","rep|Reports to|الارتباط الإداري","goal:l|Purpose|الهدف العام","duty*:m|Duties (one per line)|المهام","need:l|Requirements|المتطلبات"],"pub"),
 N("jobgive","Job assignment and acknowledgement","إسناد الوظائف والإقرار بالاطلاع",[EMP,"job*:r.jobs.n|Job|الوظيفة","from:d|From|من تاريخ","ack:d|Acknowledged on|تاريخ الإقرار"],"act"),
 N("cover","Cover lessons","حصص الانتظار",[DATE,"per*:r.bells.n|Period|الحصة",GRD,"abs:p|Absent teacher|المعلم الغائب","emp*:p|Cover teacher|معلم الانتظار","how:s|How it was used|طريقة الإشغال|Lesson=درس;Activity=نشاط;Worksheet=ورقة عمل;Supervised study=مذاكرة","file:u|Activity link|رابط التفعيل"],"plan"),
 N("complaints","Complaints and grievances","التظلمات والشكاوى",[DATE,"emp*:p|From|مقدم الشكوى","to|Sent to|الجهة المستقبلة","type:s|Type|النوع|Complaint=شكوى;Grievance=تظلم","text*:l|Details|النص","ans:l|Answer|الرد",FILE],"task"),
 N("ideas","Suggestions","الاقتراحات التطويرية",[DATE,"emp*:p|From|مقدم الاقتراح","n*|Suggestion|الاقتراح","text:l|Details|التفاصيل","ans:l|Decision|القرار"],"req"),
 N("portfolio","Professional portfolio and events","الملف المهني وسجل الأحداث",[EMP,DATE,"type:s|Type|النوع|Training=تدريب;Initiative=مبادرة;Award=تكريم;Research=بحث;Other=أخرى","n*|Title|العنوان","text:l|Details|التفاصيل",FILE]),
 N("messages","Messages to staff and parents","الرسائل للمنسوبين وأولياء الأمور",[DATE,"to*:s|To|إلى|Staff=المنسوبون;Parents=أولياء الأمور","via:s|By|الوسيلة|SMS=رسالة نصية;Email=بريد;WhatsApp=واتساب","addr|Number or email|الرقم أو البريد","text*:l|Message|الرسالة"],"pub",{send:1})]],
["Attendance","الحضور والانصراف","#c07a2c",[
 N("shifts","Working hours","أوقات الدوام الرسمي",["n*|Name|الاسم",SCH,"days|Working days|أيام العمل","from*:h|Start|بداية الدوام","to*:h|End|نهاية الدوام","grace:n|Minutes allowed|دقائق السماح"],"act"),
 N("holidays","Holidays","العطل والإجازات",["n*|Holiday|المناسبة","from*:d|First day|من","to*:d|Last day|إلى"]),
 N("attend","Attendance records","سجل الحضور والبصمة",[DATE,EMP,"shift:r.shifts.n|Working hours|الدوام","in:h|In|الدخول","out:h|Out|الخروج","kind:s|State|الحالة|Present=حاضر;Absent=غائب;On leave=إجازة;Permission=استئذان",NOTE],"req",{calc:late,cl:["Late / left early (min)","التأخير / الخروج المبكر (د)"],big:1}),
 {rep:"att",e:"Attendance report",a:"تقرير الحضور والانصراف"}]],
["Evaluation and class visits","التقييم والزيارات الصفية","#8a5fc0",[
 {link:"#selfeval",e:"Self evaluation",a:"التقييم الذاتي"},
 N("domains","Evaluation domains","مجالات التقييم",["role*:s|For|الفئة|"+ROLES,"n*|Domain|المجال","w*:n|Weight %|الوزن %","sub:m|Sub-domains (one per line)|المجالات الفرعية","by:p|Evaluator|المقيّم"],"act"),
 N("evals","Staff evaluations","تقييم أداء العاملين",[EMP,"role*:s|Evaluated as|الفئة|"+ROLES,DATE,"by:p|Evaluator|المقيّم","good:l|Strengths|نقاط القوة","better:l|To improve|فرص التحسين"],"pub",{score:"role",cl:["Result","النتيجة"]}),
 N("obstools","Observation tools (ELEOT, EREL, TOT)","أدوات الملاحظة",["n*|Tool|الأداة","max*:n|Highest mark|أعلى درجة","items*:m|Items (one per line)|البنود","guide:l|Guidance for observers|إرشادات الملاحظين"],"act",{seed:[{n:"ELEOT",max:"4",items:[["A","Equitable Learning",4],["B","High Expectations",5],["C","Supportive Learning",4],["D","Active Learning",4],["E","Progress Monitoring and Feedback",4],["F","Well-Managed Learning",4],["G","Digital Learning",3]].flatMap(x=>Array.from({length:x[2]},(_,i)=>`${x[0]}${i+1} ${x[1]}`)).join("\n")}]}),
 N("observers","Observers","إسناد الملاحظين",["tool*:r.obstools.n|Tool|الأداة","by*:p|Observer|الملاحظ","emp:p|Teacher (empty = all)|المعلم",SCH],"act"),
 N("visitplan","Visit plan","خطة الزيارات",[DATE,"tool*:r.obstools.n|Tool|الأداة","by*:p|Observer|الملاحظ","emp*:p|Teacher|المعلم","per:r.bells.n|Period|الحصة",GRD,SUB],"plan"),
 N("visits","Class visits","الزيارات الصفية",[DATE,"tool*:r.obstools.n|Tool|الأداة","emp*:p|Teacher|المعلم","by*:p|Observer|الملاحظ","type:s|Visit type|نوع الزيارة|Announced=معلنة;Unannounced=غير معلنة;Peer=تبادلية",GRD,SUB,"good:l|Strengths|نقاط القوة","better:l|To improve|فرص التحسين","read:d|Read by the teacher on|تاريخ الاطلاع"],"pub",{score:"tool",cl:["Result","النتيجة"]}),
 N("peers","Peer visits","تبادل الزيارات",[DATE,"emp*:p|Visiting teacher|المعلم الزائر","host*:p|Visited teacher|المعلم المزور","per:r.bells.n|Period|الحصة",GRD,SUB,"learn:l|What was learned|الفائدة"],"plan"),
 N("agenda","Supervisor weekly agenda","الأجندة الأسبوعية للمشرف",["by*:p|Supervisor|المشرف",DATE,"per:r.bells.n|Period|الحصة","type:s|Type|النوع|Teaching=تدريس;Fixed activity=نشاط ثابت;Class visit=زيارة صفية;Meeting=اجتماع;Other=أخرى","n*|Activity|النشاط"],"plan"),
 {rep:"obs",e:"Class visit results by teacher",a:"نتائج الزيارات حسب المعلم"}]],
["Teaching load and capacity","الطاقة الاستيعابية والنصاب","#2c9a8c",[
 N("subjects","Subjects","المواد الدراسية",["n*|Subject|المادة","dept:r.depts.n|Department|القسم"],"act"),
 N("loads","Periods needed","أنصبة المواد",["subject*:r.subjects.n|Subject|المادة","grade*:g|Grade or class|الصف / الشعبة","n*:n|Periods a week|الحصص الأسبوعية"]),
 N("able","Subjects a teacher can teach","أهلية المعلمين للتدريس",[EMP,"subject*:r.subjects.n|Subject|المادة","max:n|Most periods a week|النصاب الأعلى"]),
 N("teach","Teaching assignments","إسناد المواد للمعلمين",[EMP,"subject*:r.subjects.n|Subject|المادة","grade*:g|Grade or class|الصف / الشعبة","n*:n|Periods a week|الحصص الأسبوعية",SCH,TERM],"act"),
 N("dutytypes","Duty types","أنواع التكليفات",["n*|Duty|التكليف","n2:n|Equals periods|ما يعادل من الحصص"]),
 N("duties","Duties given to staff","إسناد التكليفات",[EMP,"duty*:r.dutytypes.n|Duty|التكليف","n:n|Equals periods|ما يعادل من الحصص","from:d|From|من","to:d|To|إلى"],"act"),
 N("vacancies","Vacancies and transfers","الشواغر والنقل",["type*:s|Type|النوع|Vacancy=شاغر;Transfer=نقل دائم;Loan to another school=تكليف بمدرسة أخرى","emp:p|Staff member|الموظف",SUB,SCH,"n:n|Periods|الحصص",DATE],"task"),
 {rep:"load",e:"Load by teacher",a:"تقرير أنصبة المعلمين"},{rep:"gap",e:"Periods without a teacher",a:"المواد غير المغطاة"}]],
["Student affairs","شؤون الطلاب","#d0587a",[
 {link:"#absence",e:"Student absence",a:"غياب الطلاب"},{link:"#gbhub",e:"Gradebook",a:"سجل الدرجات"},
 N("refreasons","Referral reasons","أسباب الإحالة",["n*|Reason|السبب","to:s|Goes to|الجهة|Supervisor=المشرف;Counsellor=الموجه"]),
 N("counsel","Counsellors and their grades","ربط الموجهين بالصفوف",["emp*:p|Counsellor|الموجه","grade*:g|Grade or class|الصف / الشعبة",STG],"act"),
 N("referrals","Referrals","الإحالات للمشرف والموجه",[DATE,STU,GRD,SUB,"from*:p|Referred by|المعلم","to*:s|Referred to|نوع الإحالة|Supervisor=المشرف;Counsellor=الموجه","why*:r.refreasons.n|Reason|السبب","did:l|What the teacher already did|إجراء المعلم","res:l|Follow-up and result|المتابعة والنتيجة"],"task"),
 N("followitems","Follow-up form items","بنود استمارة المتابعة",["n*|Item|البند"],null,{seed:["Level in class · المستوى الدراسي","Behaviour · السلوك","Homework · الواجبات","Participation · المشاركة"].map(n=>({n}))}),
 N("followups","Student follow-up forms","استمارات متابعة الطلاب",[DATE,STU,GRD,SUB,"emp:p|Teacher|المعلم","rec:l|Recommendations|التوصيات"],"req",{score:"follow",cl:["Result","النتيجة"]}),
 N("rules","Conduct rules and actions","قواعد السلوك والإجراءات",["type*:s|Type|النوع|Violation=مخالفة;Positive behaviour=سلوك متميز","deg:s|Degree|الدرجة|"+LV5,"n*|Behaviour|السلوك","act:m|Actions in order (one per line)|الإجراءات بالترتيب","pts:n|Points|الدرجات"],"act"),
 N("incidents","Conduct incidents","الوقائع السلوكية",[DATE,STU,GRD,"rule*:r.rules.n|Behaviour|السلوك","place|Place|المكان","by:p|Reported by|مسجل الواقعة","text:l|What happened|وصف الواقعة","act:l|Action taken|الإجراء المتخذ","to:p|Given to|المكلف بالمتابعة"],"task"),
 N("positive","Positive behaviour","السلوك المتميز",[DATE,STU,GRD,"rule*:r.rules.n|Behaviour|السلوك","pts:n|Points|الدرجات","by:p|Recorded by|المسجل"]),
 N("guidance","Guidance committee meetings","اجتماعات لجنة التوجيه",[DATE,"n*|Subject|الموضوع","stu:c|Student|الطالب","mem:m|Present (one per line)|الحاضرون","dec:l|Decisions|القرارات"],"plan"),
 N("groups","Teaching groups","المجموعات التعليمية",["n*|Group|المجموعة","emp:p|Teacher|المعلم",SUB,"type:s|Type|النوع|Support=دعم;Enrichment=إثراء;Club or activity=نشاط أو نادٍ","mem:m|Students (one per line)|الطلاب"],"act"),
 N("skills","Skills bank","بنك المهارات",["n*|Skill|المهارة",SUB,GRD,"group:r.groups.n|Group|المجموعة"]),
 N("skillmarks","Skill assessment","تقييم المهارات",[DATE,STU,"group:r.groups.n|Group|المجموعة","skill*:r.skills.n|Skill|المهارة","lvl*:s|Level|المستوى|Not yet=لم يتقن;Partly=أتقن جزئيًا;Mastered=أتقن"]),
 N("promorules","Promotion rules","قواعد ترحيل الصفوف",["from*:g|From grade|من صف","to*:g|To grade|إلى صف"]),
 N("promos","Student promotion record","سجل ترحيل الطلاب",[STU,"from*:g|From class|من","to*:g|To class|إلى",YEAR],"plan"),
 N("calls","Student pick-up calls","النداء الآلي",[DATE,"time:h|Time|الوقت",STU,GRD,"by|Collected by|المستلم"],"task"),
 N("parentvisits","Parent visits","زيارات أولياء الأمور",[DATE,"time:h|Time|الوقت",STU,"n*|Parent|ولي الأمر","why*|Reason|سبب الزيارة","emp:p|Met with|قابل","res:l|Result|النتيجة"],"task"),
 N("guests","Guest visits","زيارات الضيوف",[DATE,"n*|Guest|الضيف","org|From|الجهة","why*|Reason|سبب الزيارة","emp:p|Host|المستضيف","in:h|In|الدخول","out:h|Out|الخروج"])]],
["Learning resources and maintenance","مصادر التعلم والصيانة","#5a8f3c",[
 N("rooms","Rooms and labs","غرف المصادر والمعامل",["n*|Room|المرفق","type:s|Type|النوع|Laboratory=مختبر;Computer room=معمل حاسب;Library=مكتبة;Hall=قاعة;Sports=رياضي","own:p|Person in charge|المسؤول","cap:n|Places|السعة",SCH],"act"),
 N("bookings","Room bookings","حجوزات المصادر",[DATE,"room*:r.rooms.n|Room|المرفق","per*:r.bells.n|Period|الحصة","emp*:p|Teacher|المعلم",GRD,SUB,"why:l|Purpose|الغرض","done:s|Lesson took place|تم التنفيذ|Yes=نعم;No=لا"],"req",{uniq:["date","room","per"]}),
 N("fixcats","Maintenance types","تصنيفات الصيانة",["n*|Type|التصنيف"],null,{seed:["Electricity · كهرباء","Plumbing · سباكة","Air conditioning · تكييف","Computers · حاسب","Furniture · أثاث"].map(n=>({n}))}),
 N("techs","Technicians","الفنيون",["n*|Name|الاسم","cat:r.fixcats.n|Type|التصنيف",SCH,"tel|Phone|الهاتف"],"act"),
 N("fixes","Maintenance orders","إدارة الصيانة",[DATE,SCH,"place*|Place|الموقع","cat:r.fixcats.n|Type|التصنيف","pri:s|Priority|الأولوية|"+LV,"text*:l|Problem|وصف الطلب","tech:r.techs.n|Technician|الفني","did:l|Action taken|الإجراء المتخذ","end:d|Closed on|تاريخ الإغلاق"],"task")]],
["Letters and archive","الخطابات والتعاميم والأرشفة","#b08a2e",[
 N("filecats","File types","تصنيف الملفات",["n*|Type|التصنيف"]),
 N("archive","File archive","أرشيف الملفات",["n*|File|الملف","cat:r.filecats.n|Type|التصنيف",DATE,"file*:u|File link|رابط الملف",NOTE]),
 N("circulars","Circulars","التعاميم والخطابات",["no|Number|الرقم",DATE,"n*|Title|العنوان","to*:s|For|الفئة|"+WHO,STG,"text:l|Text|النص",FILE,"read:m|Read by (one per line)|اطلع عليه"],"pub",{letter:1}),
 N("letters","Assignment letters","خطابات التكليف بمهمة",[DATE,EMP,"n*|Task|المهمة","text*:l|Text|نص الخطاب","from:d|From|من","to:d|To|إلى","ack:d|Acknowledged on|تاريخ الإقرار"],"pub",{letter:1})]],
["Meetings and learning communities","الاجتماعات ومجتمعات التعلم","#4f9fc0",[
 N("meetings","Meetings","الاجتماعات",[DATE,"time:h|Time|الوقت","n*|Subject|الموضوع","place|Place|المكان","chair:p|Chair|رئيس الاجتماع","mem:m|Invited (one per line)|المدعوون","ag:m|Agenda (one per line)|جدول الأعمال","dec:m|Decisions and tasks (one per line)|القرارات والمهام","sent:d|Minutes sent on|تاريخ إرسال المحضر"],"plan"),
 N("plcs","Learning communities","مجتمعات التعلم المهنية",["n*|Community|المجتمع","lead:p|Leader|القائد","mem:m|Members (one per line)|الأعضاء","focus:l|Focus|محور العمل","res:l|Results|النتائج"],"act"),
 N("plclib","Learning community library","مكتبة مجتمعات التعلم",["n*|Title|العنوان","plc:r.plcs.n|Community|المجتمع","file*:u|Link|الرابط",NOTE])]],
["Accountability","المساءلات","#b5523b",[
 N("casetypes","Letter types","أنواع المساءلات",["n*|Type|النوع","text:l|Ready text|النص الجاهز","days:n|Days to reply|مهلة الرد بالأيام"],"act"),
 N("cases","Accountability letters","المساءلات والردود",[DATE,EMP,"type*:r.casetypes.n|Type|النوع","text*:l|Text|نص المساءلة","due:d|Reply by|آخر موعد للرد","ans:l|Reply|رد الموظف","res:l|Decision|القرار",FILE],"kase",{letter:1,due:"due"})]],
["Processes, audit and KPIs","العمليات والتدقيق والمؤشرات","#566b8c",[
 N("procs","Processes","العمليات",["no|Code|الرمز","n*|Process|العملية","dept:r.depts.n|Department|القسم","own:p|Owner|مالك العملية","steps:m|Steps (one per line)|الإجراءات","risk:l|Risks|المخاطر",SCH,FILE],"pub"),
 N("checks","Check items","عناصر التحقق",["proc*:r.procs.n|Process|العملية","n*|Check item|عنصر التحقق","ev|Evidence|الشاهد"]),
 N("procreq","New or changed process requests","طلبات إصدار وتحديث العمليات",[DATE,"type*:s|Request|الطلب|New process=إصدار عملية;Change or simplify=تحديث أو تبسيط","proc*:r.procs.n|Process|العملية","emp:p|From|مقدم الطلب","why*:l|Reason|السبب","ans:l|Review|المراجعة"],"req"),
 N("auditors","Auditors","المدققون",["emp*:p|Auditor|المدقق","proc:r.procs.n|Process|العملية",SCH],"act"),
 N("audits","Audit schedule","جدولة أعمال التدقيق",[DATE,"proc*:r.procs.n|Process|العملية","by*:p|Auditor|المدقق","emp:p|Audited person|المدقق عليه",SCH,"told:d|Notice sent on|تاريخ الإشعار"],"plan"),
 N("findings","Findings and corrective actions","ملاحظات التدقيق والإجراءات التصحيحية",[DATE,"proc*:r.procs.n|Process|العملية","type*:s|Type|النوع|Major=عدم مطابقة رئيسي;Minor=عدم مطابقة فرعي;Improvement=فرصة تحسين","text*:l|Finding|الملاحظة","own:p|Responsible|المسؤول","cause:l|Root cause|السبب الجذري","fix:l|Corrective action|الإجراء التصحيحي","due:d|Due|الموعد","rev:l|Auditor review|مراجعة المدقق"],"find",{due:"due"}),
 N("kpis","KPIs","مؤشرات الأداء",["n*|KPI|المؤشر","goal:r.goals.n|Strategic goal|الهدف الاستراتيجي","unit|Unit|الوحدة","target*:n|Target|المستهدف","every:s|Measured|دورية القياس|Monthly=شهري;Each term=فصلي;Yearly=سنوي","own:p|Owner|المسؤول"],"act"),
 N("kpivals","KPI measurements","قياس مؤشرات الأداء",[DATE,"kpi*:r.kpis.n|KPI|المؤشر","val*:n|Measured|القيمة الفعلية",NOTE],null,{calc:kpi,cl:["Of the target","نسبة التحقق"]})]],
["Risks and decisions","المخاطر والقرارات","#a04848",[
 N("riskcats","Risk types","تصنيفات المخاطر",["n*|Type|التصنيف"],null,{seed:["Safety · السلامة","Health · الصحة","Technology · التقنية","Operations · التشغيل"].map(n=>({n}))}),
 N("risks","Risks","المخاطر",["n*|Risk|الخطر","cat:r.riskcats.n|Type|التصنيف","like*:s|How likely (1–5)|الاحتمال|"+LV5,"hit*:s|Impact (1–5)|الأثر|"+LV5,"plan:l|Response plan|خطة الاستجابة","own:p|Owner|المسؤول","next:d|Next review|المراجعة القادمة"],"task",{calc:d=>{const n=d.like*d.hit;return n?`${n} · ${n>=15?"High عالٍ":n>=8?"Medium متوسط":"Low منخفض"}`:"";},cl:["Level","المستوى"]}),
 N("riskcontacts","Emergency contacts","جهات الاتصال",["n*|Name|الاسم","org|Organisation|الجهة","tel*|Phone|الهاتف","cat:r.riskcats.n|Type|التصنيف"]),
 N("riskchecks","Risk monitoring","متابعة المخاطر",[DATE,"risk*:r.risks.n|Risk|الخطر","text*:l|What was checked|المتابعة","by:p|By|بواسطة"]),
 N("decisions","Strategic decisions","القرارات الاستراتيجية",["no|Number|الرقم",DATE,"n*|Decision|القرار","goal:r.goals.n|Strategic goal|الهدف الاستراتيجي","text:l|Details|التفاصيل","own:p|Responsible|المسؤول","due:d|Due|الموعد"],"task",{due:"due",letter:1})]],
["Users and access","المستخدمون والصلاحيات","#6b7480",[
 {link:"#admin",e:"Users and permissions",a:"المستخدمون والصلاحيات"},{link:"#roles",e:"School roles",a:"الأدوار المدرسية"},{link:"#office",e:"Who can open each page",a:"صلاحيات الصفحات"}]]
];
const T={};G.forEach(g=>g[3].forEach(t=>{if(t.k){T[t.k]=t;t.c=g[2];t.F=t.f.map(x=>{const [k,e,a,o]=x.split("|"),m=k.match(/^(\w+)(\*)?(?::(.+))?$/);return {k:m[1],need:!!m[2],t:m[3]||"t",e,a,o:o?o.split(";").map(y=>y.split("=")):null};});if(t.s)t.s=t.s.map(x=>x.split("|"));}}));
window.QMS_TOOLS=T;
const Q={D:{},P:[],S:[],n:{},tool:null,q:"",st:"",f:null,home:"",page:1};
const can=()=>!!CAL.user&&!CAL.user.preview&&isAdmin();
const ar=s=>`<span class="ar">${s}</span>`,E=s=>esc(s==null?"":s).replace(/'/g,"&#39;");
const fold=s=>String(s||"").toLowerCase().replace(/[\u064B-\u0652\u0640]/g,"").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/ة/g,"ه");
const iso=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;};
const safeUrl=u=>/^https?:\/\/[^\s"'<>]+$/i.test(u||"")?u:"";
const err=e=>{const m=String(e?.message||e);return /changed/.test(m)?"This record was changed in another window. Go back and open it again.":/gone/.test(m)?"This record was already deleted.":/too_many/.test(m)?"This list is full.":/bad_form/.test(m)?"The text is too long. Shorten it and save again.":/not_admin/.test(m)?"Only the admin can open this page.":"Not saved. Check the internet and try again.";};
const rows=k=>Q.D[k]||[];
const first=(t,r)=>{const f=t.F.find(x=>x.k==="n"&&x.t!=="n")||t.F.find(x=>["p","c"].includes(x.t))||t.F.find(x=>x.t!=="d")||t.F[0];return String(r.d[f.k]||"").split("\n")[0];};
const show=(f,v)=>{if(v==null||v==="")return"";if(f.t==="s"){const o=f.o.find(x=>x[0]===v);return o&&o[1]!==o[0]?`${o[0]} · ${o[1]}`:v;}return String(v);};
const mins=h=>{const m=/^(\d\d):(\d\d)/.exec(h||"");return m?+m[1]*60+ +m[2]:null;};
function lateOf(d){const s=rows("shifts").find(x=>x.d.n===d.shift)||(rows("shifts").length===1?rows("shifts")[0]:null);if(!s||d.kind&&d.kind!=="Present")return [0,0];const i=mins(d.in),o=mins(d.out),a=mins(s.d.from),b=mins(s.d.to),g=+s.d.grace||0;const l=i!=null&&i-a>g?i-a:0,e=o!=null&&o<b?b-o:0;return [l,e];}
function late(d){if(d.kind&&d.kind!=="Present")return"";const [l,e]=lateOf(d);return l||e?`${l} / ${e}`:d.in||d.out?"0":"";}
function kpi(d){const k=rows("kpis").find(x=>x.d.n===d.kpi),t=+k?.d.target;return t&&d.val!==""&&d.val!=null?Math.round(d.val/t*100)+"%":"";}
/* marked tools: the items come from the observation tool, the evaluation domains or the follow-up items */
function items(t,d){if(t.score==="tool"){const o=rows("obstools").find(x=>x.d.n===d.tool);return o?{max:Math.min(10,Math.max(1,Math.round(+o.d.max)||4)),L:String(o.d.items||"").split("\n").map(x=>x.trim()).filter(Boolean).map(n=>({n,w:1}))}:null;}
  if(t.score==="role"){const L=rows("domains").filter(x=>x.d.role===d.role&&x.s!=="stopped").reverse();return L.length?{max:5,L:L.map(x=>({n:x.d.n,w:+x.d.w||0,sub:x.d.sub}))}:null;}
  const L=rows("followitems").slice().reverse();return L.length?{max:5,L:L.map(x=>({n:x.d.n,w:1}))}:null;}
function result(t,d){const s=d._m||[];let a=0,b=0;s.forEach(x=>{if(x.v!=null&&x.w>0){a+=x.v*x.w;b+=x.w*(d._max||5);}});return b?{p:a/b*100,avg:a/b*(d._max||5)}:null;}
const extra=(t,d)=>{if(t.calc)return t.calc(d);if(t.score){const r=result(t,d);return r?`${Math.round(r.p)}% (${r.avg.toFixed(1)}/${d._max})`:"";}return"";};
const need=t=>{const s=new Set([t.k]);t.F.forEach(f=>{if(f.t[0]==="r")s.add(f.t.split(".")[1]);});if(t.score)["obstools","domains","followitems"].forEach(x=>s.add(x));if(t.k==="attend")s.add("shifts");if(t.k==="kpivals")s.add("kpis");s.add("sections");return[...s];};
async function fetchT(ks){const L=await admApi("qms_list",{p_tools:ks})||[];ks.forEach(k=>{Q.D[k]=[];});L.forEach(r=>Q.D[r.tool]?.push(r));ks.forEach(k=>{Q.n[k]=Q.D[k].length;});}
async function people(){if(Q.pl)return;const [s,u]=await Promise.all([admApi("staff_list").catch(()=>[]),admApi("admin_users").catch(()=>[])]);
  const P=new Set();(s||[]).forEach(p=>P.add(p.ar||p.n));(u||[]).filter(x=>x.role!=="student").forEach(x=>P.add(x.n));Q.P=[...P].filter(Boolean);Q.S=(u||[]).filter(x=>x.role==="student").map(x=>({n:x.n,g:x.g||""}));Q.pl=true;}

/* ---------- shell and first page ---------- */
const view=()=>{let v=$("qmview");if(v)return v;v=document.createElement("section");v.id="qmview";v.style.display="none";$("calview").after(v);try{window.NAVMO?.observe(v,{attributes:true,attributeFilter:["style"]});}catch(_){}return v;};
const shell=(e,a,sub,back,fn,b)=>{view().innerHTML=`<div class="card tbar fade"><div><h2>${e} ${ar(a)}</h2>${sub?`<div class="cls">${sub}</div>`:""}</div><button class="out" id="qmbk" style="margin-top:0">← ${back}</button></div><div id="qmb">${b}</div>`;$("qmbk").onclick=fn;};
function home(){Q.tool=null;Q.f=null;
  shell(NAME,"إدارة المدرسة","The school quality tools. Only the admin can open them.","Dashboard",()=>goHome(),`<input type="search" id="qmh" placeholder="Find a tool · ابحث عن أداة" aria-label="Find a tool" dir="auto" value="${E(Q.home)}"><div id="qmgs"></div>`);
  const d=()=>{const q=fold(Q.home.trim());$("qmgs").innerHTML=G.map(g=>{const L=g[3].filter(t=>!q||fold(`${t.e} ${t.a} ${g[0]} ${g[1]}`).includes(q));return L.length?`<section class="panel qmg" style="--c:${g[2]}"><h3>${g[0]} ${ar(g[1])}</h3><ul>${L.map(t=>`<li><button type="button" data-go="${t.k||t.link||"rep:"+t.rep}"><span><b>${t.e}</b>${ar(t.a)}</span>${t.k?`<i>${Q.n[t.k]||""}</i>`:t.rep?"<i>Report</i>":"<i>→</i>"}</button></li>`).join("")}</ul></section>`:"";}).join("")||`<div class="panel"><p>No tool matches this search.</p></div>`;
    $("qmgs").querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{const k=b.dataset.go;if(k[0]==="#"){navGo(k);return;}k.startsWith("rep:")?report(k.slice(4)):openTool(k);});};
  $("qmh").oninput=()=>{Q.home=$("qmh").value;d();};d();}
const wait=()=>{$("qmb").innerHTML=`<div class="panel">Loading… جارٍ التحميل</div>`;};
async function guard(fn,again){const id=CAL.uid,k=Q.go=Symbol();wait();try{await fn();}catch(e){if(Q.go===k&&$("qmb")){$("qmb").innerHTML=`<div class="panel"><p>Could not load this page. Check the internet and try again.</p><button type="button" class="sbtn" id="qmre">Try again</button></div>`;$("qmre").onclick=again;}return false;}
  return CAL.uid===id&&Q.go===k&&!!$("qmb")&&view().style.display!=="none";}

/* ---------- a tool's list ---------- */
async function openTool(k){const t=T[k];Q.tool=t;Q.q="";Q.st="";Q.by="";Q.page=1;shell(t.e,t.a,"","All tools",home,"");scrollTo(0,0);
  if(await guard(async()=>{await Promise.all([fetchT(need(t)),people()]);},()=>openTool(k)))list();}
const cols=t=>{const C=t.F.filter(f=>!["l","m","u"].includes(f.t)||f.k==="n");return C.slice(0,5);};
const over=(t,r)=>t.due&&r.d[t.due]&&r.d[t.due]<iso()&&["open","doing","sent"].includes(r.s);
const found=t=>{const q=fold(Q.q.trim());return rows(t.k).filter(r=>(!Q.st||(Q.st==="late"?over(t,r):r.s===Q.st))&&(!q||fold(t.F.map(f=>show(f,r.d[f.k])).join(" ")).includes(q)));};
const chip=(t,s)=>{const x=t.s?.find(y=>y[0]===s);return x?`<span class="qms ${x[3]}">${x[1]} ${ar(x[2])}</span>`:"";};
function list(){const t=Q.tool,N=rows(t.k).length;Q.f=null;Q.go=null;
  shell(t.e,t.a,N?`${N} record${N===1?"":"s"}`:"","All tools",home,`<div class="qmbar"><button type="button" class="pbtn" id="qmnew">Add</button>${N?`<input type="search" id="qmq" placeholder="Search" aria-label="Search" dir="auto" value="${E(Q.q)}">${t.s?`<select id="qmst" aria-label="State"><option value="">All states</option>${t.s.map(s=>`<option value="${s[0]}"${Q.st===s[0]?" selected":""}>${s[1]} · ${s[2]}</option>`).join("")}${t.due?`<option value="late"${Q.st==="late"?" selected":""}>Past the due date · متأخر</option>`:""}</select>`:""}`:""}<button type="button" class="sbtn" id="qmpa">Paste from Excel</button>${N?`<button type="button" class="sbtn" id="qmcs">Excel file</button><button type="button" class="sbtn" id="qmpr">Print</button>`:""}</div><div class="panel" id="qmls"></div>${N>2?`<div class="panel" id="qmsum"></div>`:""}`);
  $("qmnew").onclick=()=>form(null);$("qmpa").onclick=paste;if(N){$("qmq").oninput=()=>{Q.q=$("qmq").value;Q.page=1;table();};if($("qmst"))$("qmst").onchange=()=>{Q.st=$("qmst").value;Q.page=1;table();};$("qmcs").onclick=csv;$("qmpr").onclick=()=>A4.print(listSheet(t),t.e);}
  table();if(N>2)sums();}
function table(){const t=Q.tool,L=found(t),C=cols(t),B=$("qmls"),sh=L.slice(0,Q.page*100);
  if(!L.length){B.innerHTML=rows(t.k).length?`<p>Nothing matches this search.</p>`:`<p>Nothing here yet. Add the first record, or paste a list from Excel.</p>${t.seed?`<button type="button" class="sbtn" id="qmseed">Add the starting list (${t.seed.length})</button>`:""}`;if($("qmseed"))$("qmseed").onclick=async()=>{$("qmseed").disabled=true;await addMany(t.seed);};return;}
  B.innerHTML=`<div class="qmsc"><table><thead><tr>${C.map(f=>`<th scope="col">${f.e}<br>${ar(f.a)}</th>`).join("")}${t.cl?`<th scope="col">${t.cl[0]}<br>${ar(t.cl[1])}</th>`:""}${t.s?`<th scope="col">State<br>${ar("الحالة")}</th>`:""}<th scope="col"><span class="qmvh">Open</span></th></tr></thead><tbody>${sh.map(r=>`<tr>${C.map(f=>`<td dir="auto">${E(show(f,r.d[f.k])).slice(0,300)||"—"}</td>`).join("")}${t.cl?`<td>${E(extra(t,r.d))||"—"}</td>`:""}${t.s?`<td>${chip(t,r.s)}${over(t,r)?`<br><small class="qmlate">Past the due date</small>`:""}</td>`:""}<td><button type="button" class="sbtn" data-o="${r.id}" aria-label="Open ${E(first(t,r))}">Open</button></td></tr>`).join("")}</tbody></table></div>${L.length>sh.length?`<button type="button" class="sbtn" id="qmmore">Show more (${L.length-sh.length})</button>`:""}`;
  B.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>form(rows(t.k).find(r=>r.id===+b.dataset.o)));if($("qmmore"))$("qmmore").onclick=()=>{Q.page++;table();};}
/* how many records by any field */
function sums(){const t=Q.tool,F=t.F.filter(f=>["s","p","c","g"].includes(f.t)||f.t[0]==="r");if(!F.length&&!t.s){$("qmsum").remove();return;}const opt=[...(t.s?[["_s","State","الحالة"]]:[]),...F.map(f=>[f.k,f.e,f.a])];if(!opt.some(o=>o[0]===Q.by))Q.by=opt[0][0];
  const m={};rows(t.k).forEach(r=>{const v=Q.by==="_s"?(x=>x?`${x[1]} · ${x[2]}`:"—")(t.s.find(s=>s[0]===r.s)):show(t.F.find(f=>f.k===Q.by),r.d[Q.by])||"—";m[v]=(m[v]||0)+1;});const L=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,15),x=L[0][1];
  $("qmsum").innerHTML=`<label class="qmby">Count by ${ar("إحصاء حسب")} <select id="qmby">${opt.map(o=>`<option value="${o[0]}"${o[0]===Q.by?" selected":""}>${o[1]} · ${o[2]}</option>`).join("")}</select></label><dl>${L.map(([k,n])=>`<div><dt dir="auto">${E(k)}</dt><dd><i style="width:${Math.max(2,n/x*100)}%"></i><b>${n}</b></dd></div>`).join("")}</dl>`;$("qmby").onchange=()=>{Q.by=$("qmby").value;sums();};}

/* ---------- a record ---------- */
function input(f,v){const a=`data-f="${f.k}"${f.need?" required":""}`,lb=`${f.e}${f.need?" *":""} ${ar(f.a)}`;
  if(f.t==="l"||f.t==="m")return `<label class="w">${lb}<textarea ${a} rows="${f.t==="m"?5:4}" maxlength="12000" dir="auto">${E(v)}</textarea></label>`;
  if(f.t==="s")return `<label>${lb}<select ${a}><option value="">Choose · اختر</option>${f.o.map(o=>`<option value="${E(o[0])}"${o[0]===v?" selected":""}>${o[1]===o[0]?o[0]:`${o[0]} · ${o[1]}`}</option>`).join("")}</select></label>`;
  const ty={d:"date",h:"time",n:"number",u:"url"}[f.t]||"text",ls=f.t==="p"?"qmdp":f.t==="c"?"qmdc":f.t==="g"?"qmdg":f.t[0]==="r"?"qmd_"+f.t.split(".")[1]:"";
  return `<label>${lb}<input type="${ty}" ${a} ${ls?`list="${ls}" autocomplete="off"`:""} ${f.t==="n"?'step="any"':""} ${f.t==="u"?'dir="ltr" placeholder="https://"':'dir="auto"'} maxlength="400" value="${E(v)}"></label>`;}
const dl=(id,L)=>`<datalist id="${id}">${[...new Set(L.filter(Boolean))].map(x=>`<option value="${E(x)}"></option>`).join("")}</datalist>`;
function form(r){const t=Q.tool,f=Q.f={d:JSON.parse(JSON.stringify(r?.d||{})),s:r?r.s:t.s?t.s[0][0]:""};if(!r)t.F.forEach(x=>{if(x.k==="date")f.d.date=iso();});const was=JSON.stringify(f);
  const refs=[...new Set(t.F.filter(x=>x.t[0]==="r").map(x=>x.t.split(".")[1]))],grades=[...rows("sections").map(x=>x.d.n),...rows("sections").map(x=>x.d.grade),...(typeof admGrades==="function"?admGrades():[]),...Q.S.map(x=>x.g)];
  shell(r?E(first(t,r)).slice(0,90)||t.e:`Add · ${t.e}`,r?t.a:"إضافة","",t.e,()=>{if(JSON.stringify(Q.f)!==was&&!confirm("Leave without saving the changes?"))return;list();},
   `<div class="panel"><form id="qmf" novalidate><div class="qmform">${t.F.map(x=>input(x,f.d[x.k])).join("")}</div><div id="qmsco"></div>${t.s?`<fieldset class="qmstt"><legend>State ${ar("الحالة")}</legend>${t.s.map(s=>`<label><input type="radio" name="qms" value="${s[0]}"${f.s===s[0]?" checked":""}> <span>${s[1]} ${ar(s[2])}</span></label>`).join("")}</fieldset>`:""}<p id="qmerr" role="alert"></p>
   <div class="qmrow"><button type="submit" class="pbtn" id="qmsv">Save</button>${r?`<button type="button" class="sbtn" id="qmp1">Print on A4</button>${t.send?`<button type="button" class="sbtn" id="qmsend">Open in the sending app</button>`:""}<button type="button" class="sbtn" id="qmdup">Copy to a new record</button><button type="button" class="sbtn" id="qmdel">Delete</button>`:`<button type="button" class="sbtn" id="qmsn">Save and add another</button>`}</div></form>
   ${r?t.F.filter(x=>x.t==="u"&&safeUrl(r.d[x.k])).map(x=>`<p><a href="${E(safeUrl(r.d[x.k]))}" target="_blank" rel="noopener noreferrer">${x.e} ↗</a></p>`).join("")+`<details><summary>History ${ar("السجل")}</summary><ul>${(r.log||[]).slice().reverse().map(x=>`<li>${new Date(x.at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})} · <bdi>${E(x.by)}</bdi> ${chip(t,x.s)}</li>`).join("")}</ul></details>`:""}</div>
   ${dl("qmdp",Q.P)}${dl("qmdc",Q.S.map(x=>x.n))}${dl("qmdg",grades)}${refs.map(k=>dl("qmd_"+k,rows(k).filter(x=>x.s!=="stopped").map(x=>x.d.n))).join("")}`);
  scrollTo(0,0);const W=$("qmf"),say=m=>{if($("qmerr"))$("qmerr").textContent=m;};
  const score=()=>{if(!t.score)return;const B=$("qmsco"),I=items(t,f.d),old=f.d._m||[];
    /* a saved record keeps its own items, so later changes to the tool do not change old results */
    const same=r&&r.d._m&&(t.score==="follow"||r.d[t.score]===f.d[t.score]);const L=same?f.d._m:I?I.L.map(x=>({n:x.n,w:x.w,...(x.sub?{sub:x.sub}:{}),v:old.find(o=>o.n===x.n)?.v??null})):null,mx=same?r.d._max:I?.max;
    if(!L){delete f.d._m;delete f.d._max;const k=t.score==="tool"?"obstools":t.score==="role"?"domains":"followitems";B.innerHTML=t.score!=="follow"&&!f.d[t.score]?`<p>Choose ${t.score==="tool"?"the tool":"the role"} to see the items to mark.</p>`:`<p>There are no items to mark yet. Add them in ${T[k].e}.</p>`;return;}
    f.d._m=L;f.d._max=mx;B.innerHTML=`<h3>Marks ${ar("الدرجات")}</h3><div class="qmmk">${L.map((x,i)=>`<label><span dir="auto">${E(x.n)}${t.score==="role"?` (${x.w}%)`:""}${x.sub?`<small>${E(x.sub).replace(/\n/g," · ")}</small>`:""}</span><select data-m="${i}"><option value="">Not marked</option>${Array.from({length:mx},(_,n)=>`<option${x.v===n+1?" selected":""}>${n+1}</option>`).join("")}</select></label>`).join("")}</div><p id="qmres" aria-live="polite"></p>`;
    const res=()=>{const q=result(t,f.d);$("qmres").textContent=q?`Result: ${Math.round(q.p)}% · average ${q.avg.toFixed(1)} of ${mx}`:"";};res();B.querySelectorAll("[data-m]").forEach(s=>s.onchange=()=>{f.d._m[+s.dataset.m].v=s.value?+s.value:null;res();});};score();
  W.querySelectorAll("[data-f]").forEach(i=>i.addEventListener(i.tagName==="SELECT"?"change":"input",()=>{const k=i.dataset.f;f.d[k]=i.value;if(t.score===k)score();
    if(k==="stu"){const s=Q.S.find(x=>x.n===i.value),g=W.querySelector('[data-f="grade"]');if(s&&g&&!g.value){g.value=f.d.grade=s.g;}}
    if(t.k==="cases"&&k==="type"){const c=rows("casetypes").find(x=>x.d.n===i.value),x=W.querySelector('[data-f="text"]'),u=W.querySelector('[data-f="due"]');if(c){if(c.d.text&&!x.value.trim())x.value=f.d.text=c.d.text;if(+c.d.days>0&&!u.value){const z=new Date();z.setDate(z.getDate()+ +c.d.days);u.value=f.d.due=`${z.getFullYear()}-${String(z.getMonth()+1).padStart(2,"0")}-${String(z.getDate()).padStart(2,"0")}`;}}}}));
  W.querySelectorAll('[name="qms"]').forEach(i=>i.onchange=()=>{f.s=i.value;});
  const bad=()=>{for(const x of t.F){const el=W.querySelector(`[data-f="${x.k}"]`),v=String(f.d[x.k]??"").trim();if(el.validity.badInput||x.need&&!v){el.focus();return `Fill in: ${x.e} · ${x.a}`;}if(x.t==="u"&&v&&!safeUrl(v)){el.focus();return "The link must start with https://";}}
    if(f.d.from&&f.d.to&&t.F.some(x=>x.k==="from"&&"dh".includes(x.t))&&f.d.to<f.d.from)return "The end cannot be before the start.";
    if(t.uniq&&f.s!=="refused"){const o=rows(t.k).find(x=>x.id!==r?.id&&x.s!=="refused"&&t.uniq.every(k=>fold(x.d[k])===fold(f.d[k])));if(o)return `Already booked at this time by ${o.d.emp}.`;}return"";};
  const save=async more=>{const m=bad();say(m);if(m)return;const bs=W.querySelectorAll("button");bs.forEach(b=>b.disabled=true);
    try{await admApi("qms_save",{p_id:r?.id||null,p_tool:t.k,p_data:f.d,p_status:f.s,p_up:r?.up||null});}catch(e){say(err(e));bs.forEach(b=>b.disabled=false);return;}
    lxToast("Saved");await fetchT([t.k]).catch(()=>{});if(Q.f!==f||!$("qmf"))return;more?form(null):list();};
  W.onsubmit=e=>{e.preventDefault();save(false);};if($("qmsn"))$("qmsn").onclick=()=>save(true);
  if(r){$("qmp1").onclick=()=>A4.print(oneSheet(t,{...r,d:f.d,s:f.s}),first(t,r));$("qmdup").onclick=()=>{const d=JSON.parse(JSON.stringify(f.d));form(null);Object.assign(Q.f.d,d);const g=Q.f;$("qmf").querySelectorAll("[data-f]").forEach(i=>{i.value=g.d[i.dataset.f]??"";});if(t.score)$("qmf").querySelector(`[data-f="${t.score}"]`)?.dispatchEvent(new Event("change"));};
    if($("qmsend"))$("qmsend").onclick=()=>{const a=String(f.d.addr||"").trim(),x=encodeURIComponent(f.d.text||""),n=a.replace(/[^\d]/g,"");if(!a){say("Write the number or the email first.");return;}const u=f.d.via==="Email"?`mailto:${encodeURIComponent(a)}?body=${x}`:f.d.via==="WhatsApp"?`https://wa.me/${n}?text=${x}`:`sms:${a.replace(/[^\d+]/g,"")}?body=${x}`;window.open(u,"_blank","noopener");};
    $("qmdel").onclick=async()=>{if(!confirm("Delete this record?"))return;try{await admApi("qms_del",{p_id:r.id,p_undo:false});await fetchT([t.k]).catch(()=>{Q.D[t.k]=rows(t.k).filter(x=>x.id!==r.id);});lxToast("Deleted");list();const b=document.createElement("button");b.type="button";b.className="sbtn";b.textContent="Undo delete";b.onclick=async()=>{b.disabled=true;try{await admApi("qms_del",{p_id:r.id,p_undo:true});await fetchT([t.k]);if(Q.tool===t&&!Q.f)list();}catch(e){lxToast(err(e),true);b.disabled=false;}};document.querySelector("#qmview .qmbar")?.append(b);}catch(e){say(err(e));}};}}

/* ---------- Excel and print ---------- */
async function addMany(L){const t=Q.tool;try{const r=await admApi("qms_add",{p_tool:t.k,p_rows:L,p_status:t.s?t.s[0][0]:""});lxToast(`Added: ${r.n}`);}catch(e){lxToast(err(e),true);if($("qmerr"))$("qmerr").textContent=err(e);if($("qmseed"))$("qmseed").disabled=false;if($("qmgo"))$("qmgo").disabled=false;return;}
  await fetchT([t.k]).catch(()=>{});if(Q.tool===t&&$("qmb"))list();}
const two=n=>String(n).padStart(2,"0");
function cell(f,v){v=String(v||"").trim();if(!v)return"";let m;v=v.replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c));
  if(f.t==="d"){if((m=/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(v)))v=[m[1],two(m[2]),two(m[3])].join("-");else if((m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/.exec(v)))v=[m[3],two(m[2]),two(m[1])].join("-");else return null;const d=new Date(v+"T00:00:00Z");return !isNaN(d)&&d.toISOString().slice(0,10)===v?v:null;}
  if(f.t==="h"){if(!(m=/^(\d{1,2}):(\d\d)(?::\d\d)?\s*(am|pm|ص|م)?$/i.exec(v)))return null;let h=+m[1];if(/pm|م/i.test(m[3]||"")&&h<12)h+=12;if(/am|ص/i.test(m[3]||"")&&h===12)h=0;return h<24&&+m[2]<60?`${two(h)}:${m[2]}`:null;}
  if(f.t==="n")return isFinite(v)?v:null;if(f.t==="u")return safeUrl(v)||null;
  if(f.t==="s"){const o=f.o.find(x=>x.some(y=>fold(y)===fold(v))||fold(x.join(" · "))===fold(v));return o?o[0]:null;}return v;}
/* rows copied from Excel: tabs between cells, and quotes around a cell that holds a line break */
function grid(s){const R=[[""]];let q=false;for(let i=0;i<s.length;i++){const c=s[i],r=R[R.length-1];if(q){if(c==='"'){if(s[i+1]==='"'){r[r.length-1]+='"';i++;}else q=false;}else r[r.length-1]+=c;}else if(c==='"'&&r[r.length-1]==="")q=true;else if(c==="\t")r.push("");else if(c==="\n")R.push([""]);else if(c!=="\r")r[r.length-1]+=c;}return R.filter(r=>r.some(x=>x.trim()));}
function paste(){const t=Q.tool,F=t.F;Q.f={};
  shell(`Paste from Excel · ${t.e}`,"لصق من إكسل","",t.e,()=>{if($("qmt").value.trim()&&!confirm("Leave without adding this list?"))return;list();},`<div class="panel"><p>Copy the rows from Excel and paste them here. Keep the columns in this order:</p><ol class="qmcols">${F.map(f=>`<li>${f.e}${f.need?" *":""} ${ar(f.a)}</li>`).join("")}</ol><p>Columns with * are needed. Dates in the sheet: day/month/year. A heading row is skipped.</p><label>Rows ${ar("الصفوف")}<textarea id="qmt" rows="9" dir="auto"></textarea></label><p id="qmerr" role="alert"></p><button type="button" class="pbtn" id="qmgo" disabled>Add</button></div>`);
  let L=[];$("qmt").oninput=()=>{let R=grid($("qmt").value);const h=fold(R[0]?.[0]||"");const hd=R.length&&[F[0].e,F[0].a,`${F[0].e} · ${F[0].a}`].some(x=>fold(x)===h.trim());if(hd)R=R.slice(1);let m="";
    L=R.map((r,i)=>{const d={};F.forEach((f,j)=>{const v=cell(f,r[j]);if(!m&&(v===null||f.need&&!v))m=`Row ${i+1+(hd?1:0)}: ${v===null?"cannot read":"missing"} ${f.e} · ${f.a}`;if(v)d[f.k]=v;});return d;});if(L.length>1000)m="Paste 1000 rows or fewer at a time.";
    $("qmerr").textContent=m;$("qmgo").disabled=!!m||!L.length;$("qmgo").textContent=L.length?`Add ${L.length} record${L.length===1?"":"s"}`:"Add";};
  $("qmgo").onclick=()=>{$("qmgo").disabled=true;addMany(L);};}
function file(name,R){const q=v=>{v=String(v??"");if(/^[=+\-@\t]/.test(v)&&!/^-?[\d.]+%?$/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`;};const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+R.map(r=>r.map(q).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8"}));a.download=`${name.replace(/[^A-Za-z0-9 ]/g,"").trim().replace(/ +/g,"-")}-${iso()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
function csv(){const t=Q.tool;file(t.e,[[...t.F.map(f=>`${f.e} · ${f.a}`),...(t.cl?[t.cl.join(" · ")]:[]),...(t.s?["State · الحالة"]:[])],...found(t).map(r=>[...t.F.map(f=>show(f,r.d[f.k])),...(t.cl?[extra(t,r.d)]:[]),...(t.s?[(x=>x?`${x[1]} · ${x[2]}`:"")(t.s.find(s=>s[0]===r.s))]:[])])]);}
const arv=(f,v)=>f.t==="s"?(f.o.find(o=>o[0]===v)||[])[1]||v:f.t==="d"&&v?A4.dAr(v):v;
const sheet=(h,m,b)=>`<article class="rqa4 qma4" dir="rtl" lang="ar">${A4.head(m)}<h1>${h[1]}<small dir="ltr">${h[0]}</small></h1>${b}</article>`;
const tab=(H,R)=>`<table><thead><tr>${H.map(x=>`<th>${x}</th>`).join("")}</tr></thead><tbody>${R.map(r=>`<tr>${r.map(c=>`<td dir="auto">${E(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
function listSheet(t){const C=cols(t),L=found(t);return sheet([t.e,t.a],[["التاريخ",A4.dAr(iso())],["العدد",L.length]],tab(["م",...C.map(f=>f.a),...(t.cl?[t.cl[1]]:[]),...(t.s?["الحالة"]:[])],L.map((r,i)=>[i+1,...C.map(f=>arv(f,r.d[f.k])),...(t.cl?[extra(t,r.d)]:[]),...(t.s?[(t.s.find(s=>s[0]===r.s)||[])[2]]:[])])));}
function oneSheet(t,r){const st=(t.s?.find(s=>s[0]===r.s)||[])[2],m=[["الرقم",`<bdi dir="ltr">${r.id}</bdi>`],["التاريخ",A4.dAr(r.d.date||iso())]],F=t.F.filter(f=>r.d[f.k]&&!(f.k==="date"));
  const long=F.filter(f=>"lm".includes(f.t)),short=F.filter(f=>!"lm".includes(f.t)&&f.t!=="u");
  return sheet([t.e,t.a],m,`<table class="qm1"><tbody>${short.map(f=>`<tr><th>${f.a}</th><td dir="auto">${E(arv(f,r.d[f.k]))}</td></tr>`).join("")}${t.cl&&extra(t,r.d)?`<tr><th>${t.cl[1]}</th><td>${E(extra(t,r.d))}</td></tr>`:""}${st?`<tr><th>الحالة</th><td>${st}</td></tr>`:""}</tbody></table>${r.d._m?tab(["البند","الدرجة"],r.d._m.map(x=>[x.n,x.v==null?"—":`${x.v} / ${r.d._max}`])):""}${long.map(f=>`<h2>${f.a}</h2>${f.t==="m"?`<ol>${String(r.d[f.k]).split("\n").filter(x=>x.trim()).map(x=>`<li dir="auto">${E(x)}</li>`).join("")}</ol>`:`<div class="rqbd" dir="auto">${E(r.d[f.k])}</div>`}`).join("")}${t.letter?`<section class="qmsig"><p>التوقيع: ..............................</p><p>توقيع المستلم: ..............................</p></section>`:""}`);}

/* ---------- reports that join several tools ---------- */
const REP={att:{k:["attend","shifts"],h:["Staff member","Days present","Days absent","Leave / permission","Minutes late","Minutes left early"],ha:["الموظف","أيام الحضور","أيام الغياب","إجازة / استئذان","دقائق التأخير","دقائق الخروج المبكر"],range:1,
  f:L=>{const m={};L.forEach(r=>{const x=m[r.d.emp]=m[r.d.emp]||[r.d.emp,0,0,0,0,0],k=r.d.kind||"Present";if(k==="Present"){x[1]++;const [l,e]=lateOf(r.d);x[4]+=l;x[5]+=e;}else if(k==="Absent")x[2]++;else x[3]++;});return Object.values(m);}},
 obs:{k:["visits"],h:["Teacher","Tool","Visits","Average","Last visit"],ha:["المعلم","الأداة","عدد الزيارات","المتوسط","آخر زيارة"],range:1,
  f:L=>{const m={};L.forEach(r=>{const q=result(T.visits,r.d);if(!q)return;const x=m[r.d.emp+"\n"+r.d.tool]=m[r.d.emp+"\n"+r.d.tool]||{e:r.d.emp,t:r.d.tool,n:0,s:0,l:""};x.n++;x.s+=q.p;if(r.d.date>x.l)x.l=r.d.date;});return Object.values(m).map(x=>[x.e,x.t,x.n,Math.round(x.s/x.n)+"%",x.l]);}},
 load:{k:["teach","duties","able"],h:["Teacher","Lessons a week","Duties (as periods)","Total","Most allowed","Difference"],ha:["المعلم","الحصص الأسبوعية","التكليفات","المجموع","النصاب الأعلى","الفرق"],
  f:()=>{const m={},g=e=>m[e]=m[e]||[0,0];rows("teach").filter(r=>r.s!=="stopped").forEach(r=>{g(r.d.emp)[0]+=+r.d.n||0;});rows("duties").filter(r=>r.s!=="stopped").forEach(r=>{g(r.d.emp)[1]+=+r.d.n||0;});return Object.entries(m).map(([e,x])=>{const M=Math.max(0,...rows("able").filter(r=>r.d.emp===e).map(r=>+r.d.max||0)),s=x[0]+x[1];return [e,x[0],x[1],s,M||"—",M?M-s:"—"];});}},
 gap:{k:["loads","teach"],h:["Subject","Grade or class","Needed","Given","Still missing"],ha:["المادة","الصف / الشعبة","المطلوب","المسند","المتبقي"],
  f:()=>{const m={};rows("loads").forEach(r=>{const k=r.d.subject+"\n"+r.d.grade;(m[k]=m[k]||[r.d.subject,r.d.grade,0,0])[2]+=+r.d.n||0;});rows("teach").filter(r=>r.s!=="stopped").forEach(r=>{const x=m[r.d.subject+"\n"+r.d.grade];if(x)x[3]+=+r.d.n||0;});return Object.values(m).filter(x=>x[2]>x[3]).map(x=>[...x,x[2]-x[3]]);}}};
const rt=k=>G.flatMap(g=>g[3]).find(t=>t.rep===k);
async function report(k){const R=REP[k],t=rt(k);Q.tool=null;shell(t.e,t.a,"","All tools",home,"");scrollTo(0,0);if(!await guard(()=>fetchT(R.k),()=>report(k)))return;let a="",b="",L=[];
  $("qmb").innerHTML=`<div class="qmbar">${R.range?`<label>From ${ar("من")}<input type="date" id="qma"></label><label>To ${ar("إلى")}<input type="date" id="qmz"></label>`:""}<button type="button" class="sbtn" id="qmcs">Excel file</button><button type="button" class="sbtn" id="qmpr">Print</button></div><div class="panel" id="qmls"></div>`;
  const d=()=>{L=R.f(rows(R.k[0]).filter(r=>!R.range||(!a||r.d.date>=a)&&(!b||r.d.date<=b))).sort((x,y)=>String(x[0]).localeCompare(String(y[0]),"ar"));$("qmcs").disabled=$("qmpr").disabled=!L.length;
    $("qmls").innerHTML=L.length?`<div class="qmsc"><table><thead><tr>${R.h.map((x,i)=>`<th scope="col">${x}<br>${ar(R.ha[i])}</th>`).join("")}</tr></thead><tbody>${L.map(r=>`<tr>${r.map(c=>`<td dir="auto">${E(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:`<p>${k==="gap"?"No missing periods. This compares Periods needed with Teaching assignments.":`Nothing to show yet. This report reads: ${R.k.map(x=>T[x].e).join(", ")}.`}</p>`;};
  if(R.range){$("qma").onchange=()=>{a=$("qma").value;d();};$("qmz").onchange=()=>{b=$("qmz").value;d();};}
  $("qmcs").onclick=()=>file(t.e,[R.h.map((x,i)=>`${x} · ${R.ha[i]}`),...L]);$("qmpr").onclick=()=>A4.print(sheet([t.e,t.a],[["التاريخ",A4.dAr(iso())]],tab(R.ha,L)),t.e);d();}

/* ---------- entry points ---------- */
async function openQms(){if(!can())return;hideAllViews();const v=view();v.style.display="block";Q.home="";scrollTo(0,0);home();const id=CAL.uid;
  try{const n=await admApi("qms_counts");if(CAL.uid!==id)return;Q.n=n||{};if(!Q.tool&&$("qmgs"))$("qmgs").querySelectorAll("[data-go]").forEach(b=>{if(T[b.dataset.go])b.querySelector("i").textContent=Q.n[b.dataset.go]||"";});}catch(_){lxToast("Could not reach the records. Check the internet.",true);}}
window.openQms=openQms;VIEWS.qmview=KEY;
const off=()=>{const v=$("qmview");Q.f=null;Q.go=null;if(v){v.style.display="none";v.innerHTML="";}};
{const hv=hideAllViews;hideAllViews=function(){const r=hv.apply(this,arguments);off();return r;};}
["openCourses","openProgress","openLesson","openCalendar","openAnalytics"].forEach(n=>{const f=window[n];if(typeof f==="function")window[n]=function(){off();return f.apply(this,arguments);};});
{const gh=goHome;goHome=function(){off();return gh.apply(this,arguments);};}
{const ng=navGo;navGo=function(u){if(u===KEY){if(can())openQms();else goHome();return;}return ng.apply(this,arguments);};}
{const lo=logout;logout=function(){off();Object.assign(Q,{D:{},P:[],S:[],n:{},pl:false,tool:null});return lo.apply(this,arguments);};}
META[NAME]={c:"#566b8c",ar:"إدارة المدرسة",svg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5c0 4.500-3 8-7 10-4-2-7-5.500-7-10V6z"/><path d="M9 11.500l2.200 2.200 4-4.200"/></svg>'};
if(typeof SK_KEY!=="undefined"&&!SK_KEY[NAME])SK_KEY[NAME]="tools";
{const rt0=renderTiles;renderTiles=function(box,links){if(Array.isArray(links)){links=links.filter(x=>x[1]!==KEY);if(CAL.user&&box.id==="tiles"&&CAL.user.t&&can())links=[...links,[NAME,KEY]];}
  const r=rt0.call(this,box,links);box.querySelectorAll(`a[href="${KEY}"]`).forEach(a=>{if(a._qm)return;a._qm=1;a.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();openQms();},true);const g=a.querySelector(".go");if(g)g.textContent="Quality, staff and school tools →";});return r;};}
document.head.insertAdjacentHTML("beforeend",`<style>
#qmview{width:100%;max-width:1100px}#qmview *{letter-spacing:0}#qmview .ar{unicode-bidi:isolate}#qmview :is(.sbtn,.pbtn){min-height:44px;justify-content:center;text-align:center}#qmview button:disabled{opacity:.5;cursor:default}
#qmview :is(input:not([type=radio]),select,textarea){width:100%;min-height:44px;padding:9px 11px;border-radius:8px;border:1px solid #8fa0ae;background:#fff;color:#10232f;font:inherit;font-size:15px;font-weight:400}#qmview ::placeholder{color:#5b6b76;opacity:1}#qmh{margin:14px 0}
#qmgs{columns:2;column-gap:16px}#qmview .qmg{break-inside:avoid;margin:0 0 16px}.qmg h3{margin:0 0 8px;padding-inline-start:12px;border-inline-start:5px solid var(--c)}.qmg ul{list-style:none;margin:0;padding:0}.qmg li+li{border-top:1px solid color-mix(in srgb,currentColor 14%,transparent)}
.qmg button{width:100%;min-height:48px;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 4px;background:none;border:0;color:inherit;font:inherit;text-align:start;cursor:pointer}.qmg button:hover b{text-decoration:underline}.qmg button span:first-child{display:grid;min-width:0}.qmg b{font-size:15.500px;font-weight:600}.qmg button .ar{font-size:14px}.qmg i{font-style:normal;font-size:14px;flex:none}
.qmbar,.qmrow{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.qmbar{margin:14px 0}#qmview .qmbar input[type=search]{flex:1 1 200px;width:auto}#qmview .qmbar select{width:auto}.qmbar label{display:grid;gap:4px;font-size:14px;margin:0}
.qmsc{overflow-x:auto}.qmsc table{width:100%;border-collapse:collapse;font-size:15px}.qmsc :is(th,td){padding:9px 10px;text-align:start;vertical-align:middle;border-bottom:1px solid color-mix(in srgb,currentColor 16%,transparent)}.qmsc th{font-size:13.500px}.qmsc td{min-width:84px;max-width:300px;overflow-wrap:anywhere}.qmvh{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.qms{display:inline-block;font-size:13px;font-weight:700;padding:4px 10px;border-radius:99px;color:#fff;background:#56616b}.qms.y{background:#8a5a00}.qms.g{background:#1b7a4b}.qms.r{background:#b42318}.qms.b{background:#24609a}#qmview .qms .ar{color:inherit}.qmlate{font-weight:700}
#qmmore{margin-top:12px}#qmsum{margin-top:14px}#qmview .qmby{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-start;margin:0}#qmview .qmby select{width:auto}#qmsum dl{margin:12px 0 0}#qmsum dl div{display:grid;grid-template-columns:minmax(0,240px) 1fr;gap:12px;padding:5px 0}#qmsum :is(dt,dd){margin:0;overflow-wrap:anywhere}#qmsum dd{display:flex;align-items:center;gap:8px}#qmsum dd i{height:12px;border-radius:3px;background:#4f8fd6;max-width:calc(100% - 50px)}
.qmform{display:grid;grid-template-columns:1fr 1fr;gap:14px}.qmform .w{grid-column:1/-1}#qmview :is(.qmform label,.panel>label:not(.qmby)){display:grid;grid-template-columns:minmax(0,1fr);justify-content:stretch;align-content:start;gap:5px;margin:0;font-size:14px;font-weight:600}#qmview label .ar{justify-self:start}
.qmstt{border:0;margin:16px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:4px 20px}.qmstt legend{font-weight:700;font-size:14px;padding:0}#qmview .qmstt label{display:flex;align-items:center;gap:8px;min-height:44px;margin:0;font-size:15px}.qmstt input{width:20px;height:20px;margin:0}
.qmmk{display:grid;gap:2px}#qmview .qmmk label{display:grid;grid-template-columns:1fr 140px;gap:12px;align-items:center;justify-content:stretch;margin:0;padding:5px 0;font-size:15px}.qmmk small{display:block;font-size:13px}#qmres,#qmerr{font-weight:700}#qmerr{min-height:1.3em;margin:12px 0}#qmview details{margin-top:16px}#qmview summary{cursor:pointer;min-height:44px;display:flex;align-items:center;gap:6px}#qmview details li{margin:6px 0}.qmcols{columns:2;margin:8px 0;padding-inline-start:24px}#qmsco h3{margin:18px 0 8px}
@media(max-width:760px){#qmgs{columns:1}.qmform{grid-template-columns:1fr}#qmsum dl div{grid-template-columns:1fr;gap:2px}.qmcols{columns:1}}
.qma4 table{width:100%;border-collapse:collapse;font-size:10.500pt;line-height:1.45;margin-bottom:4mm}.qma4 :is(th,td){border:.75pt solid #777;padding:1.300mm 2mm;text-align:right;overflow-wrap:anywhere}.qma4 th{background:#eee;font-weight:700}.qma4 tr{break-inside:avoid}.qma4 .qm1 th{width:48mm}.qma4 ol{margin:0 0 3mm;padding-right:7mm}.qmsig{display:flex;justify-content:space-between;margin-top:12mm;break-inside:avoid}
</style>`);
})();
