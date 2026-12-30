// Sve što se u kvizu menja je u ovom fajlu.
// Broj telefona za WhatsApp, samo cifre sa pozivnim, npr. "381601234567". Dok je prazno, klijent sam bira kome šalje.
const TEL="";

// Oprema koju vežba traži: t = samo telo, b = bučice, s = šipka, k = klupa, v = vratilo, m = samo teretana
const EQ={b:"Bučice",s:"Šipka i tegovi",k:"Klupa",v:"Vratilo",m:"Teretana"};
const zna=a=>a.iskustvo&&a.iskustvo[0]!="Početnik",prob=a=>["bol","zdravlje"].some(k=>(a[k]||[]).some(x=>!x.startsWith("Ništa")));

const PITANJA=[
{id:"start",t:"intro",q:"Napravi program sa mnom",h:"Odgovori na nekoliko pitanja o sebi i izaberi vežbe koje ti leže. Na osnovu toga ti slažem program treninga. Nema tačnih i netačnih odgovora."},
{id:"osnovno",t:"form",naziv:"Osnovno",q:"Prvo osnovno",f:[{id:"ime",l:"Ime",w:1,ac:"given-name"},{id:"god",l:"Godine",min:12,max:99},{id:"pol",l:"Pol",o:["Muški","Ženski"]},{id:"vis",l:"Visina",u:"cm",min:120,max:230},{id:"tez",l:"Težina",u:"kg",min:30,max:300}]},
{id:"cilj",t:"one",naziv:"Cilj",q:"Šta ti je glavni cilj?",o:["Skidanje kilograma","Više mišića","Zatezanje i definicija","Više snage","Kondicija i zdravlje"]},
{id:"iskustvo",t:"one",naziv:"Iskustvo",q:"Koliko poznaješ teretanu?",o:[["Početnik","Tek krećem ili je prošlo dosta od poslednjeg treninga"],["Razumem ponešto","Znam osnovne vežbe, ali nemam svoj plan"],["Imam iskustva","Treniram redovno i znam šta mi prija"]]},
{id:"gde",t:"one",naziv:"Gde trenira",q:"Gde ćeš da treniraš?",o:["Teretana","Kod kuće","Napolju"]},
{id:"oprema",t:"many",naziv:"Oprema",q:"Šta od opreme imaš?",h:"Označi sve što imaš.",none:"Ništa od ovoga",when:a=>a.gde&&a.gde[0]!="Teretana",o:["Bučice","Šipka i tegovi","Klupa","Vratilo","Elastične trake","Ništa od ovoga"]},
{id:"dana",t:"one",k:"days",naziv:"Treninga nedeljno",q:"Koliko dana nedeljno možeš da treniraš?",h:"Realno, a ne u idealnoj nedelji.",o:["2","3","4","5","6"]},
{id:"dani",t:"many",k:"two",naziv:"Dani koji odgovaraju",q:"Koji dani ti odgovaraju?",none:"Svejedno mi je",o:["Ponedeljak","Utorak","Sreda","Četvrtak","Petak","Subota","Nedelja","Svejedno mi je"]},
{id:"trajanje",t:"one",k:"two",naziv:"Trajanje treninga",q:"Koliko vremena imaš za jedan trening?",o:["30 do 45 min","60 min","75 min","90 min"]},
{id:"posao",t:"one",naziv:"Posao",q:"Kako ti izgleda radni dan?",o:["Uglavnom sedim","Uglavnom stojim ili hodam","Radim fizički posao"]},
{id:"koraci",t:"one",naziv:"Koraka dnevno",q:"Koliko koraka praviš dnevno?",h:"Pogledaj u telefonu, u aplikaciji za zdravlje.",o:["Manje od 5.000","5.000 do 10.000","Više od 10.000","Ne znam"]},
{id:"bol",t:"many",k:"two",naziv:"Boli ili smeta",q:"Da li te nešto boli?",h:"Označi sve što te boli ili ti smeta kad treniraš.",none:"Ništa me ne boli",o:["Ništa me ne boli","Vrat","Rame","Lakat ili zglob šake","Donja leđa","Kuk","Koleno","Skočni zglob"]},
{id:"zdravlje",t:"many",naziv:"Zdravlje",q:"Da li imaš nešto od ovoga?",h:"Ako imaš, pre prvog treninga pitaj lekara šta smeš da radiš.",none:"Ništa od ovoga",o:["Ništa od ovoga","Srce ili pritisak","Dijabetes","Astma","Skorašnja operacija ili povreda","Trudnoća ili skorašnji porođaj","Nešto drugo"]},
{id:"opis",t:"text",naziv:"Opis tegobe",q:"Opiši mi to ukratko",l:"Šta te muči i od kada",ph:"Npr. desno rame, zaboli kad guram iznad glave",opt:1,when:prob},
{id:"fokus",t:"many",k:"two",max:2,naziv:"Fokus",q:"Na čemu hoćeš najviše da radimo?",h:"Izaberi najviše dva.",none:"Sve podjednako",o:["Sve podjednako","Grudi","Leđa","Ramena","Ruke","Noge","Gluteus","Stomak"]},
{id:"biranje",t:"one",naziv:"Bira vežbe",q:"Hoćeš li da biraš vežbe?",h:"Pokazaću ti kako se svaka radi. Crveno je mišić koji radi.",when:zna,o:[["Da, hoću da biram","Mišić po mišić, dodirneš vežbu koja ti leži"],["Ne, izaberi ti","Preskačeš ovaj deo"]]},
{t:"vezbe",when:a=>zna(a)&&a.biranje&&a.biranje[0].startsWith("Da")},
{id:"kile",t:"form",naziv:"Radne kilaže",q:"Koliko dižeš za oko 8 ponavljanja?",h:"Upiši samo ono što radiš, ostalo ostavi prazno.",opt:1,when:a=>a.iskustvo&&a.iskustvo[0]=="Imam iskustva",f:[{id:"k1",l:"Bench press",u:"kg",min:1,max:400,opt:1},{id:"k2",l:"Čučanj",u:"kg",min:1,max:500,opt:1},{id:"k3",l:"Mrtvo dizanje",u:"kg",min:1,max:500,opt:1},{id:"k4",l:"Zgibovi, koliko komada",min:1,max:100,opt:1}]},
{id:"nevoli",t:"text",naziv:"Ne voli",q:"Koje vežbe ne voliš?",l:"Vežbe koje ne želiš u programu",ph:"Npr. bugarski čučanj",opt:1,when:zna},
{id:"kardio",t:"many",k:"two",naziv:"Kardio",q:"Koji kardio ti najviše prija?",none:"Ne volim kardio",o:["Traka uz nagib","Trčanje","Bicikl","Steper","Hodanje napolju","Ne volim kardio"]},
{id:"napomena",t:"text",naziv:"Napomena",q:"Ima li još nešto što treba da znam?",ph:"Npr. radim u smenama, pa jedne nedelje treniram ujutru",opt:1},
{id:"kraj",t:"kraj",q:"Proveri i pošalji",h:"Kad dodirneš dugme, otvoriće se WhatsApp sa tvojim odgovorima. Tamo još samo pošalji poruku."}
];

// Vežbe po pokretu. max = koliko sme da izabere. Vežba: [slika, naziv, oprema, kratko objašnjenje]
const VEZBE=[
{id:"grudi-ravno",m:"Grudi",q:"Ravni potisak",max:1,o:[
 ["ben","Bench press šipkom","sk","Spusti šipku do grudi, pa je guraj pravo gore."],
 ["cp","Potisak bučicama","bk","Bučice idu dublje od šipke i svaka ruka radi za sebe."],
 ["cpm","Chest press mašina","m","Mašina vodi pokret, pa samo guraš napred."],
 ["skl","Sklekovi","t","Telo je prava linija, šake šire od ramena."]]},
{id:"grudi-koso",m:"Grudi",q:"Kosi potisak",max:1,o:[
 ["kbs","Kosi bench šipkom","sk","Klupa je na oko 30 stepeni, šipka ide na gornji deo grudi."],
 ["kcp","Kosi potisak bučicama","bk","Isti ugao klupe, bučice spuštaš pored grudi."],
 ["kma","Kosa mašina","m","Guraš napred i gore, leđa su uz naslon."]]},
{id:"grudi-treca",m:"Grudi",q:"Treća vežba",max:1,o:[
 ["raz","Razvlačenja na sajlama","m","Zatvori ruke ispred grudi kao da nekoga grliš."],
 ["pec","Pec deck mašina","m","Sediš i spajaš ručke ispred sebe."],
 ["rzb","Razvlačenja bučicama","bk","Otvori ruke u stranu, pa ih spoji iznad grudi."],
 ["prop","Propadanja","m","Nagni se malo napred i spuštaj polako."]]},
{id:"rame-prednje",m:"Prednje rame",q:"Potisak za ramena",max:1,o:[
 ["pot","Potisak bučicama","bk","Leđa su uz naslon, guraš od ušiju pravo gore."],
 ["vop","Vojnički potisak šipkom","s","Stojiš i guraš šipku od brade iznad glave."],
 ["pom","Potisak na mašini","m","Mašina vodi pokret, ti guraš gore."],
 ["ppb","Prednje podizanje bučica","b","Podigni ruke ispred sebe do visine ramena."]]},
{id:"rame-srednje",m:"Srednje rame",q:"Podizanje u stranu",max:1,o:[
 ["let_","Letenja bučicama","b","Podigni ruke u stranu do visine ramena."],
 ["lsa","Letenja na sajli","m","Jedna ruka, sajla vuče celim putem."],
 ["lma","Letenja na mašini","m","Sediš i podižeš ručke u stranu."]]},
{id:"rame-zadnje",m:"Zadnje rame",q:"Povlačenje unazad",max:1,o:[
 ["fp","Face pull","m","Vuci uže ka licu, laktovi su visoko."],
 ["opd","Obrnuti pec deck","m","Grudi su uz naslon, širiš ruke unazad."],
 ["zlp","Letenja u pretklonu","b","Nagni se i podigni bučice u stranu."]]},
{id:"lat",m:"Lat",q:"Širina leđa",max:1,o:[
 ["lat","Lat mašina, široki hvat","m","Vuci šipku ka gornjem delu grudi."],
 ["lus","Lat mašina, uski hvat","m","Vuci ručku ka grudima, laktovi idu uz telo."],
 ["zgi","Zgibovi","v","Povuci se dok brada ne pređe šipku."],
 ["plo","Pulover na sajli","m","Ruke su skoro ispružene, spuštaš šipku do butina."]]},
{id:"ledja-sredina",m:"Sredina leđa",q:"Veslanje",max:1,o:[
 ["vm","Veslanje na sajli","m","Vuci ka stomaku i spoji lopatice."],
 ["vma","Veslanje na mašini","m","Grudi su uz naslon, pa donja leđa odmaraju."],
 ["vsi","Veslanje šipkom","s","Nagni se ravnih leđa i vuci šipku ka stomaku."],
 ["vb","Veslanje bučicom","bk","Osloni se na klupu i vuci lakat ka kuku."]]},
{id:"ledja-gornja",m:"Gornja leđa",q:"Trapez",max:1,o:[
 ["slb","Sleganje bučicama","b","Podigni ramena ka ušima, ruke su opuštene."],
 ["sls","Sleganje šipkom","s","Isti pokret, samo sa šipkom ispred tela."],
 ["vsh","Veslanje širokim hvatom","m","Vuci šipku ka grudima, laktovi idu u stranu."]]},
{id:"ledja-donja",m:"Donja leđa",q:"Donja leđa",max:1,o:[
 ["hip","Hiperekstenzija","m","Podigni se dok telo ne bude u jednoj liniji."],
 ["mrt","Mrtvo dizanje","s","Leđa su ravna, šipka ide uz noge."],
 ["sup","Supermen","t","Ležiš na stomaku i podižeš ruke i noge."]]},
{id:"kvadriceps",m:"Prednja loža",q:"Kvadriceps",max:2,o:[
 ["cuc","Čučanj sa šipkom","s","Spuštaj se kao da sedaš, pete ostaju na podu."],
 ["lpr","Leg press","m","Guraš platformu nogama, leđa su oslonjena."],
 ["ne","Nožna ekstenzija","m","Sediš i ispružaš kolena do kraja."],
 ["isk","Hodajući iskorak","t","Dugačak korak, zadnje koleno ide skoro do poda."],
 ["bug","Bugarski čučanj","k","Zadnja noga je na klupi, radi prednja."],
 ["gob","Goblet čučanj","b","Držiš jednu bučicu ispred grudi."],
 ["cub","Čučanj bez težine","t","Ruke su ispred tela, radi samo telo."]]},
{id:"zadnja-loza",m:"Zadnja loža",q:"Zadnja loža",max:1,o:[
 ["zl","Ležeća zadnja loža","m","Ležiš na stomaku i savijaš kolena."],
 ["zls","Sedeća zadnja loža","m","Sediš i povlačiš pete ispod sebe."],
 ["rds","Rumunsko dizanje šipkom","s","Guraš kukove unazad, leđa su ravna."],
 ["rdb","Rumunsko dizanje bučicama","b","Isti pokret, samo sa bučicama."]]},
{id:"gluteus",m:"Gluteus",q:"Gluteus",max:1,o:[
 ["hth","Hip thrust","sk","Gornja leđa su na klupi, guraš kukove gore."],
 ["kik","Zanoženje na sajli","m","Zanožavaš jednu nogu, trup miruje."],
 ["gbr","Podizanje kukova na podu","t","Ležiš na leđima i podižeš kukove."]]},
{id:"listovi",m:"Listovi",q:"Listovi",max:1,o:[
 ["stl","Stojeći podizaj na prste","t","Pete idu ispod ivice, pa skroz gore."],
 ["sel","Sedeći podizaj na prste","m","Težina je na kolenima, podižeš pete."],
 ["lis","Listovi na leg pressu","m","Guraš platformu samo prednjim delom stopala."]]},
{id:"biceps",m:"Biceps",q:"Biceps",max:3,o:[
 ["sp","Pregib šipkom","s","Laktovi ostaju uz telo, bez ljuljanja."],
 ["bp","Pregib bučicama","b","Dlanovi gledaju napred i gore."],
 ["ham","Hammer pregib","b","Dlanovi gledaju jedan u drugi."],
 ["saj","Pregib na sajli","m","Sajla vuče celim putem."],
 ["pre","Skotova klupa","m","Nadlaktice su oslonjene, pa nema varanja."]]},
{id:"triceps",m:"Triceps",q:"Triceps",max:3,o:[
 ["pd","Pushdown na sajli","m","Laktovi miruju uz telo, ispružaš ruke nadole."],
 ["tig","Triceps iznad glave","b","Spusti bučicu iza glave, pa ispruži ruke."],
 ["sku","Francuski potisak","sk","Ležiš i spuštaš šipku iza glave."],
 ["us","Uski sklekovi","t","Šake su uže od ramena, laktovi idu uz telo."]]}
];
