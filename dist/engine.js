/* FormSaathi's offline evidence reader. All sample policies below are fictional. */
(() => {
  "use strict";
  const field = (id,label,hi,required=true,type="text",value="") => ({id,label,hi,required,type,value,page:1});
  const rule = (fieldId,keys,en,hi,page=2) => ({fieldId,keys,en,hi,page});
  function sample(meta,fields,rules) {
    const formText = [meta.title,"Teaching sample • Fictional college form","Applicant details", ...fields.map(f => f.label + (f.required ? " *" : "") + ": __________________")].join("\n");
    const pages = [{number:1,text:formText}];
    for (const number of [...new Set(rules.map(r=>r.page))]) {
      pages.push({number,text:[number === 2 ? "Instructions for applicants" : "Submission checklist", ...rules.filter(r=>r.page===number).map(r=>r.en)].join("\n")});
    }
    for (const f of fields) {
      const instruction = rules.find(r => r.fieldId===f.id);
      if (instruction) Object.assign(f,{help:instruction.en,helpHi:instruction.hi});
    }
    return {...meta,pages,fields,rules};
  }
  const name = () => field("name","Full name","पूरा नाम",true,"text","Ananya Sharma");
  const email = () => field("email","Email address","ईमेल पता",true,"email","ananya@example.org");
  const nameRule = rule("name","name spelling surname naam नाम उपनाम वर्तनी","Write your full name exactly as it appears on your student identity card.","अपना पूरा नाम ठीक वैसा लिखें जैसा आपके छात्र पहचान पत्र में है।");
  const emailRule = rule("email","email mail ईमेल मेल संपर्क","Enter an email address that you check regularly for application updates.","आवेदन से जुड़ी सूचना के लिए ऐसा ईमेल पता लिखें जिसे आप नियमित रूप से देखते हैं।");
  const scholarship = sample({id:"scholarship",title:"Merit Scholarship Application",titleHi:"मेधा छात्रवृत्ति आवेदन",category:"Scholarship",icon:"graduation-cap",description:"Review a student scholarship application and its supporting documents.",descHi:"छात्रवृत्ति आवेदन और उसके सहायक दस्तावेज़ जाँचें।"},[
    name(),field("age","Age in years","आयु (वर्ष)",true,"number","17"),email(),field("income","Annual family income (INR)","वार्षिक पारिवारिक आय (रुपये)",true,"number"),field("course","Programme of study","पाठ्यक्रम",true,"text","B.Tech CSE"),field("signature","Signature / signatory name","हस्ताक्षर / हस्ताक्षरकर्ता का नाम")
  ],[nameRule,rule("age","age years umar उम्र आयु","Enter your age in completed years on the date you submit the application.","आवेदन जमा करने की तारीख तक अपनी आयु पूरे वर्षों में लिखें।"),emailRule,
    rule("income","income earnings salary rupees aay आय आमदनी वेतन प्रमाण","Enter total annual family income in Indian rupees. Use the amount shown on your current income certificate.","अपने वर्तमान आय प्रमाणपत्र में दी गई कुल वार्षिक पारिवारिक आय भारतीय रुपयों में लिखें।"),
    rule("course","course programme program degree branch पाठ्यक्रम कोर्स शाखा","Use the full programme name shown on your enrolment record.","अपने नामांकन रिकॉर्ड में दिया गया पूरा पाठ्यक्रम नाम लिखें।"),
    rule("signature","sign signed signature signatory guardian parent minor seventeen seventeen-year-old 17 18 hastakshar हस्ताक्षर नाबालिग अभिभावक माता पिता साइन","Applicants under 18 must have a parent or legal guardian sign the declaration. Applicants aged 18 or above must sign it themselves.","18 वर्ष से कम आयु के आवेदक की घोषणा पर माता-पिता या कानूनी अभिभावक हस्ताक्षर करें। 18 वर्ष या उससे अधिक आयु के आवेदक स्वयं हस्ताक्षर करें।"),
    rule("","attachment attach documents proof checklist upload copy supporting lagana दस्तावेज संलग्न लगाना कागज़ जरूरी","Attach a copy of your student identity card, latest marksheet and current income certificate.","अपने छात्र पहचान पत्र, नवीनतम अंकपत्र और वर्तमान आय प्रमाणपत्र की प्रतियाँ संलग्न करें।",3),
    rule("","submit submission office where kahan jama जमा कहाँ कार्यालय","Submit the signed form and supporting copies to the student services office.","हस्ताक्षरित फ़ॉर्म और सहायक प्रतियाँ छात्र सेवा कार्यालय में जमा करें।",3)
  ]);
  const hostel = sample({id:"hostel",title:"Hostel Admission Form",titleHi:"छात्रावास प्रवेश फ़ॉर्म",category:"Accommodation",icon:"house",description:"Check resident details, emergency contact and hostel requirements.",descHi:"निवासी विवरण, आपातकालीन संपर्क और छात्रावास की शर्तें जाँचें।"},[
    name(),email(),field("studentid","Student ID","छात्र आईडी",true,"text","DEMO-014"),field("contact","Emergency contact number","आपातकालीन संपर्क नंबर",true,"tel"),field("preference","Room preference","कमरे की पसंद",false),field("signature","Applicant signature / name","आवेदक के हस्ताक्षर / नाम")
  ],[nameRule,emailRule,rule("studentid","identity enrolment enrollment id roll आईडी अनुक्रमांक","Copy the student ID from your current enrolment record.","अपने वर्तमान नामांकन रिकॉर्ड से छात्र आईडी लिखें।"),
    rule("contact","emergency contact phone mobile number telephone digits आपातकालीन फोन मोबाइल अंक नंबर","Provide a 10-digit mobile number for a person the hostel may contact in an emergency.","किसी ऐसे व्यक्ति का 10 अंकों का मोबाइल नंबर दें जिससे छात्रावास आपात स्थिति में संपर्क कर सके।"),
    rule("preference","room preference single double kamra कमरा कमरे पसंद","Room preference is optional. The warden allocates rooms subject to availability.","कमरे की पसंद बताना वैकल्पिक है। वार्डन उपलब्धता के अनुसार कमरे आवंटित करते हैं।"),
    rule("signature","signature sign applicant hastakshar हस्ताक्षर साइन","The student applying for accommodation must sign the resident declaration.","छात्रावास के लिए आवेदन करने वाले विद्यार्थी को निवासी घोषणा पर हस्ताक्षर करना होगा।"),
    rule("","attachment documents proof attach photo checklist दस्तावेज संलग्न कागज़ फोटो","Attach one passport-size photograph and a copy of your student identity card.","एक पासपोर्ट आकार की तस्वीर और अपने छात्र पहचान पत्र की प्रति संलग्न करें।",3),
    rule("","submit submission where office jama kahan जमा कहाँ कार्यालय","Submit the signed application to the hostel office.","हस्ताक्षरित आवेदन छात्रावास कार्यालय में जमा करें।",3)
  ]);
  const noc = sample({id:"noc",title:"Internship NOC Request",titleHi:"इंटर्नशिप अनापत्ति प्रमाणपत्र आवेदन",category:"Internship",icon:"briefcase-business",description:"Check placement details and prepare an internship NOC request.",descHi:"इंटर्नशिप विवरण जाँचें और अनापत्ति प्रमाणपत्र का अनुरोध तैयार करें।"},[
    name(),field("company","Host organisation","मेज़बान संस्था",true,"text","Example Labs"),field("start","Internship start date","इंटर्नशिप आरंभ तिथि",true,"date"),field("end","Internship end date","इंटर्नशिप समाप्ति तिथि",true,"date"),field("supervisor","Faculty supervisor","संकाय पर्यवेक्षक"),email()
  ],[nameRule,rule("company","company organisation organization employer संस्था कंपनी संगठन","Enter the host organisation's name exactly as printed on the internship offer letter.","मेज़बान संस्था का नाम इंटर्नशिप प्रस्ताव पत्र के अनुसार लिखें।"),
    rule("start","start beginning joining aarambh आरंभ शुरू प्रारंभ","Enter the internship start date from the offer letter.","प्रस्ताव पत्र से इंटर्नशिप की आरंभ तिथि लिखें।"),
    rule("end","end finish duration dates ending तारीख समाप्ति अवधि अंतिम","Enter the end date from your offer letter. It must be on or after the start date.","प्रस्ताव पत्र से समाप्ति तिथि लिखें। यह आरंभ तिथि के दिन या उसके बाद होनी चाहिए।"),
    rule("supervisor","supervisor faculty guide mentor professor पर्यवेक्षक शिक्षक मार्गदर्शक","Write the name of the faculty member supervising your internship.","अपनी इंटर्नशिप की देखरेख करने वाले संकाय सदस्य का नाम लिखें।"),emailRule,
    rule("","documents attachment attach proof checklist letter दस्तावेज संलग्न पत्र कागज़","Attach the host organisation's offer letter showing the internship dates.","मेज़बान संस्था का प्रस्ताव पत्र संलग्न करें जिसमें इंटर्नशिप की तिथियाँ हों।",3),
    rule("","submit submission where approval office kahan jama जमा कहाँ कार्यालय स्वीकृति","Submit the request to your department office for approval by the head of department.","विभागाध्यक्ष की स्वीकृति के लिए आवेदन अपने विभाग के कार्यालय में जमा करें।",3)
  ]);
  function words(text) {
    return (String(text||"").normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]);
  }
  const stop = new Set(words("the a an and as by from in is it of on or to with do does did me my i this these that what which who how should can need must enter write please tell explain about for form application field this here there hain hai hoga kya kaise ka ki ke ko mujhe main mera meri isme mai ye yeh karein karu bharu likhu should required मैं में का की के को से यह इस क्या कैसे कौन मुझे हैं है लिखें भरना चाहिए बताएँ करें फ़ॉर्म"));
  const canonical = w => ({
    signs:"sign", signing:"sign", signatures:"signature", parents:"parent", guardians:"guardian",
    minors:"minor", emails:"email", names:"name", attachments:"attachment", attached:"attach",
    attaching:"attach", submitting:"submit", submitted:"submit", photocopies:"copy", copies:"copy",
    rooms:"room", dates:"dates", fathers:"parent", father:"parent", mother:"parent",
    हस्ताक्षरकर्ता:"हस्ताक्षर", दस्तावेज़:"दस्तावेज", दस्तावेजों:"दस्तावेज", दस्तावेज़ों:"दस्तावेज",
    कागजात:"कागज़", kagaz:"documents", dastavej:"documents", dastavez:"documents",
    jama:"submit", jamaah:"submit", jamma:"submit", kiske:"who", kaun:"who", हस्ताक्षरित:"हस्ताक्षर"
  }[w]||w);
  const tokens = text => [...new Set(words(text).map(canonical).filter(w=>!stop.has(w)))];
  const noEvidence = lang => ({answer:lang==="hi"?"इस प्रश्न का स्पष्ट उत्तर दस्तावेज़ में नहीं मिला। कृपया संबंधित निर्देश जोड़ें या जारी करने वाले कार्यालय से पूछें।":"I couldn’t find a passage that answers this question. Add the relevant instructions or check with the issuing office.",citations:[],mode:"insufficient"});
  const limits = /\b(deadline|last date|fees?|costs?|eligib\w*|cutoff|threshold|maximum|minimum|limits?|guarantee\w*|scholarship amount|award amount|how much will|kitn[ai] (?:fees|rashi)|penalt\w*|late|percent\w*|cgpa|scholarship (?:value|worth)|income cap|how long|how many days|processing time)\b|शुल्क|पात्रता|समय सीमा|अंतिम तारीख|सीमा|प्रतिशत|कितनी छात्रवृत्ति/i;
  const broad = /(?:this field|selected field|fill (?:this|it)|write here|enter here|explain this|help with this|isme|kya bhar|क्या भर|इस फ़ील्ड|यहाँ क्या|क्या लिख)/i;
  function ask(doc,fieldId,question,lang="en") {
    if(!doc || !String(question||"").trim()) return noEvidence(lang);
    const active = doc.fields.find(f=>f.id===fieldId);
    const q = tokens(question);
    const source = (page,quote) => doc.pages.some(p=>p.number===page && p.text.includes(quote));
    if (doc.rules) {
      if (limits.test(question)) return noEvidence(lang);
      const scored = doc.rules.filter(r=>source(r.page,r.en)).map(r=>{
        const keys=words(r.keys).map(canonical);
        const score=q.reduce((n,t)=>n+(keys.includes(t)?2:0),0);
        return {r,score: score>0 && active && r.fieldId===active.id ? score+0.25:score};
      }).sort((a,b)=>b.score-a.score);
      let r = scored[0]?.score ? scored[0].r : undefined;
      if (!r && active && (broad.test(question)||q.length===0&& /field|फ़ील्ड/.test(question))) r=scored.find(x=>x.r.fieldId===active.id)?.r;
      if (!r) return noEvidence(lang);
      return {answer:lang==="hi"?r.hi:r.en,citations:[{page:r.page,quote:r.en}],mode:"evidence"};
    }
    const base = broad.test(question)&&active ? tokens(active.label) : q;
    if(!base.length) return noEvidence(lang);
    const scored=[];
    for(const p of doc.pages) for(const chunk of p.text.split(/\n+|(?<=[.!?।])\s+/)) {
      const quote=chunk.trim();
      if (quote.length<14 || /^.{1,80}:\s*[_\s]*$/.test(quote)) continue;
      const w=new Set(tokens(quote));
      const matches=base.filter(t=>w.has(t)).length;
      if(matches>=Math.min(base.length,2)) scored.push({page:p.number,quote,score:matches/base.length+(p.number===active?.page?0.02:0)});
    }
    scored.sort((a,b)=>b.score-a.score);
    if(!scored.length) return noEvidence(lang);
    const {page,quote}=scored[0];
    return {answer:(lang==="hi"?"संबंधित मूल अंश — ":"Closest source passage — ")+quote,citations:[{page,quote}],mode:"extractive"};
  }
  function fromPages(title,pages,fields=[]) {
    const clean=(pages||[]).map((p,i)=>({number:Number(p.number)||i+1,text:String(p.text||"")}));
    const found=[];
    const seen=new Set();
    function add(raw,p) {
      let label=String(raw.label||raw.name||"").replace(/\s*[*＊]\s*$/,"").trim();
      if(!label || label.length>120 || seen.has(label.toLowerCase())) return;
      seen.add(label.toLowerCase());
      const prefix=label.toLowerCase().replace(/[^a-z\d]+/g,"-").replace(/^-|-$/g,"")||"field";
      const type=raw.type==="email"||/e-?mail|ईमेल/i.test(label)?"email":raw.type==="date"?"date":raw.type==="number"?"number":"text";
      found.push({...raw,id:prefix+"-"+found.length,label,hi:raw.hi||label,page:p,required:!!raw.required,type,value:String(raw.value??"")});
    }
    fields.forEach(f=>add(f,Number(f.page)||1));
    if(!found.length)for(const p of clean)for(const line of p.text.split(/\r?\n/)) {
      const m=line.trim().match(/^([\p{L}][\p{L}\p{M}\p{N} (),./#&'’–-]{1,65}?)(\s*\*)?\s*(?::\s*(.*)|_{3,})$/u);
      if(m)add({label:m[1],required:!!m[2],value:(m[3]||"").replace(/^[_.\s]+$/,"")},p.number);
    }
    const id=globalThis.crypto?.randomUUID?.()||"import-"+Date.now()+"-"+Math.random().toString(36).slice(2);
    return {id,title,titleHi:title,category:"Uploaded form",icon:"file-text",description:"Imported application",descHi:"आयातित आवेदन",fields:found,pages:clean};
  }
  const choiceKey = text => text.normalize("NFKC").trim().replace(/\s+/g," ").toLowerCase();

  function explicitChoices(pages) {
    const rules = new Map();
    for (const page of pages || []) {
      // Only bind an instruction when it explicitly names the field and both alternatives.
      const pattern = /(?:^|[.!?]\s+|\n)\s*(?:choose|select) either ([^.!?;:]{1,160}?) as (?:your|the) ([^.!?;:]{1,100})[.!?]/gi;
      for (const match of page.text.matchAll(pattern)) {
        const options = match[1].split(/\s+or\s+/i).map(text => text.trim().replace(/\s+/g," "));
        if (options.length !== 2 || options.some(text => !text || /[,;]/.test(text))) continue;
        const key = choiceKey(match[2]);
        const previous = rules.get(key);
        if (!rules.has(key)) rules.set(key,{options,page:page.number});
        else if (previous && !options.every(option => previous.options.some(old => choiceKey(old) === choiceKey(option)))) rules.set(key,null);
      }
    }
    return rules;
  }
  function review(doc,values={},lang="en") {
    const hi=lang==="hi", out=[];
    const choices = explicitChoices(doc.pages);
    function issue(f,detail) {out.push({label:hi?f.hi||f.label:f.label,detail,fieldId:f.id,severity:"issue"});}
    const val = f=>String(values[f.id]??f.value??"").trim();
    for(const f of doc.fields) {
      const v=val(f);
      const rule = choices.get(choiceKey(f.label));
      if (v && rule && !rule.options.some(option => choiceKey(option) === choiceKey(v))) {
        const [first,second] = rule.options;
        issue(f,hi ? `पृष्ठ ${rule.page} के अनुसार “${first}” या “${second}” चुनें।` : `Choose “${first}” or “${second}” (page ${rule.page}).`);
      } else if(!v&&f.required)issue(f,hi?"यह आवश्यक फ़ील्ड खाली है।":"This required field is empty.");
      else if(v&&f.type==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))issue(f,hi?"ईमेल पता जाँचें।":"Check the email address format.");
      else if(v&&f.type==="number"&&!Number.isFinite(Number(v)))issue(f,hi?"मान संख्या में लिखें।":"Enter a numeric value.");
      else if(v&&doc.id==="scholarship"&&f.id==="age"&&(!Number.isInteger(Number(v))||Number(v)<0))issue(f,hi?"आयु पूरे वर्षों में लिखें।":"Enter age in completed, non-negative years.");
      else if(v&&doc.id==="scholarship"&&f.id==="income"&&Number(v)<0)issue(f,hi?"आय ऋणात्मक नहीं हो सकती।":"Income must be zero or greater.");
      else if(v&&doc.id==="hostel"&&f.id==="contact"&&!/^\d{10}$/.test(v.replace(/[ -]/g,"")))issue(f,hi?"10 अंकों का मोबाइल नंबर लिखें।":"The sample instructions require a 10-digit mobile number.");
    }
    if(doc.id==="noc") {
      const a=val(doc.fields.find(f=>f.id==="start")), end=doc.fields.find(f=>f.id==="end");
      if(a&&val(end)&&val(end)<a)issue(end,hi?"समाप्ति तिथि आरंभ तिथि से पहले है।":"The end date precedes the start date.");
    }
    if(doc.id==="scholarship") {
      const sig=doc.fields.find(f=>f.id==="signature"), age=val(doc.fields.find(f=>f.id==="age"));
      if(val(sig)&&age&&Number(age)<18)out.push({label:hi?"अभिभावक के हस्ताक्षर":"Guardian signature",fieldId:sig.id,severity:"check",detail:hi?"आवेदक 18 वर्ष से कम है। मूल फ़ॉर्म पर अभिभावक के हस्ताक्षर की पुष्टि करें।":"Applicant is under 18. Confirm a parent or legal guardian has signed the original form."});
    }
    const checklist=doc.rules?.find(r=>r.page===3 && r.keys.includes("attach"));
    if(checklist)out.push({label:hi?"सहायक दस्तावेज़":"Supporting documents",fieldId:"",severity:"check",detail:hi?checklist.hi:checklist.en});
    if(!doc.fields.length)out.push({label:hi?"मानवीय जाँच आवश्यक":"Manual field review",fieldId:"",severity:"check",detail:hi?"कोई फ़ील्ड नहीं मिली। मूल दस्तावेज़ देखकर भरी हुई जानकारी जाँचें।":"No fields were detected. Check the original form manually."});
    return out;
  }
  globalThis.FS={samples:[scholarship,hostel,noc],ask,review,fromPages};
})();
