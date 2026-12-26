import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const dbUrl =
  process.env.DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/haqdesk?schema=public';
const schemaMatch = dbUrl.match(/[?&]schema=([^&]+)/);
const adapter = new PrismaPg(
  { connectionString: dbUrl },
  schemaMatch ? { schema: schemaMatch[1] } : undefined,
);
const prisma = new PrismaClient({ adapter });

async function main() {
  const playbooks = [
    {
      lawCode: 'DGCA_CAR',
      sectorName: 'Airlines & Aviation',
      clauseTitle: 'DGCA CAR Section 3, Series M, Part II (Refund of Airline Tickets)',
      verifiedClauseText:
        'For credit card payments, airlines must process refunds within 7 days of cancellation. Airlines cannot force passengers to accept credit shells/vouchers in lieu of a cash refund without explicit passenger consent.',
      ackSlaHours: 48,
      resolutionSlaDays: 7,
    },
    {
      lawCode: 'ECOMMERCE_RULES_2020',
      sectorName: 'E-Commerce & Quick Commerce',
      clauseTitle: 'Consumer Protection (E-Commerce) Rules, 2020 — Rule 4(4) & 4(5)',
      verifiedClauseText:
        'Every e-commerce entity must appoint a Grievance Officer who must acknowledge any consumer complaint within 48 hours of receipt and redress the complaint within 1 month from the date of receipt.',
      ackSlaHours: 48,
      resolutionSlaDays: 30,
    },
    {
      lawCode: 'CPA_2019_WARRANTY',
      sectorName: 'Appliances & Electronics',
      clauseTitle: 'Consumer Protection Act, 2019 — Section 2(9) & Section 2(11)',
      verifiedClauseText:
        'Consumers have the right to redressal against unfair trade practices and deficiency in service. Failure to honor valid warranty repairs or repeated unresolved service tickets constitutes actionable deficiency in service.',
      ackSlaHours: 48,
      resolutionSlaDays: 15,
    },
    {
      lawCode: 'TRAI_TELECOM',
      sectorName: 'Telecom & Broadband',
      clauseTitle: 'TRAI Telecom Consumers Complaint Redressal Regulations, 2012',
      verifiedClauseText:
        'Telecom operators must provide a 2-tier redressal mechanism: Complaint Centre followed by an Appellate Authority. Unresolved network outages or wrongful billing beyond SLA must be escalated to the Nodal/Appellate Authority.',
      ackSlaHours: 72,
      resolutionSlaDays: 10,
    },
    {
      lawCode: 'RBI_OMBUDSMAN',
      sectorName: 'Banking, Cards & UPI',
      clauseTitle: 'Reserve Bank — Integrated Ombudsman Scheme, 2021',
      verifiedClauseText:
        'Banks and payment system participants must reverse failed UPI/card debits within T+1 to T+5 days per RBI TAT circular and escalate unresolved grievances to the Principal Nodal Officer before RBI CMS filing.',
      ackSlaHours: 48,
      resolutionSlaDays: 30,
    },
  ];

  for (const pb of playbooks) {
    await prisma.legalPlaybook.upsert({
      where: { lawCode: pb.lawCode },
      update: pb,
      create: pb,
    });
  }

  const b = (
    brandName: string,
    aliases: string[],
    sectorCode: string,
    officialDomain: string,
    grievanceEmail: string,
    nodalEmail: string | null = null,
    appellateEmail: string | null = null,
  ) => ({
    brandName,
    aliases,
    sectorCode,
    officialDomain,
    grievanceEmail,
    nodalEmail,
    appellateEmail,
  });

  const brands = [
    // 1. Airlines & Aviation (DGCA_CAR — 10)
    b('IndiGo', ['indigo', 'interglobe', '6e', 'indigo airlines'], 'DGCA_CAR', 'goindigo.in', 'customer.relations@goindigo.in', 'nodalofficer@goindigo.in', 'appellateauthority@goindigo.in'),
    b('Air India', ['air india', 'airindia', 'ai'], 'DGCA_CAR', 'airindia.com', 'contactus@airindia.com', 'nodalofficer@airindia.com', 'appellate.authority@airindia.com'),
    b('Air India Express', ['air india express', 'aix'], 'DGCA_CAR', 'airindiaexpress.com', 'grievance@airindiaexpress.com', 'nodalofficer@airindiaexpress.com'),
    b('Akasa Air', ['akasa', 'akasa air', 'qp'], 'DGCA_CAR', 'akasaair.com', 'info@akasaair.com', 'nodalofficer@akasaair.com', 'appellate@akasaair.com'),
    b('SpiceJet', ['spicejet', 'spice jet', 'sg'], 'DGCA_CAR', 'spicejet.com', 'custrelations@spicejet.com', 'nodalofficer@spicejet.com', 'appellateauthority@spicejet.com'),
    b('Vistara', ['vistara', 'uk'], 'DGCA_CAR', 'airvistara.com', 'custrelations@airvistara.com', 'nodalofficer@airvistara.com'),
    b('Alliance Air', ['alliance air', '9i'], 'DGCA_CAR', 'allianceair.in', 'support@allianceair.in', 'nodalofficer@allianceair.in'),
    b('Star Air', ['star air', 's5'], 'DGCA_CAR', 'starair.in', 'customercare@starair.in', 'nodalofficer@starair.in'),
    b('Fly91', ['fly91', 'fly 91'], 'DGCA_CAR', 'fly91.in', 'care@fly91.in', 'nodalofficer@fly91.in'),
    b('Emirates India', ['emirates', 'ek'], 'DGCA_CAR', 'emirates.com', 'customer.affairs@emirates.com', 'nodal.india@emirates.com'),

    // 2. Appliances, ACs & Electronics (CPA_2019_WARRANTY — 40)
    b('LG', ['lg', 'lg india', 'lg electronics'], 'CPA_2019_WARRANTY', 'lge.com', 'serviceindia@lge.com', 'lg.escalation@lge.com'),
    b('Samsung', ['samsung', 'samsung india'], 'CPA_2019_WARRANTY', 'samsung.com', 'support.india@samsung.com', 'nodal.india@samsung.com'),
    b('Hitachi', ['hitachi', 'hitachi ac', 'johnson controls hitachi'], 'CPA_2019_WARRANTY', 'hitachiaircon.com', 'customercare@jci-hitachi.com', 'grievance@jci-hitachi.com'),
    b('Croma', ['croma', 'croma ac', 'tata croma', 'infiniti retail'], 'CPA_2019_WARRANTY', 'croma.com', 'customersupport@croma.com', 'grievance.officer@croma.com'),
    b('Carrier', ['carrier', 'carrier midea', 'carrier ac'], 'CPA_2019_WARRANTY', 'carriermideaindia.com', 'customercare@carriermidea.com', 'grievance@carriermidea.com'),
    b('O General', ['o general', 'ogeneral', 'fujitsu general'], 'CPA_2019_WARRANTY', 'ogeneral-india.com', 'support@ogeneral-india.com', 'grievance@ogeneral-india.com'),
    b('Haier', ['haier', 'haier india', 'haier ac'], 'CPA_2019_WARRANTY', 'haier.com', 'customercare@haierindia.com', 'grievance@haierindia.com'),
    b('Godrej', ['godrej', 'godrej appliances', 'godrej ac'], 'CPA_2019_WARRANTY', 'godrej.com', 'smartcare@godrej.com', 'grievance@godrej.com'),
    b('Lloyd', ['lloyd', 'lloyd ac', 'havells lloyd'], 'CPA_2019_WARRANTY', 'mylloyd.com', 'customercare@havells.com', 'grievance@havells.com'),
    b('Panasonic', ['panasonic', 'panasonic india'], 'CPA_2019_WARRANTY', 'panasonic.com', 'helpline@in.panasonic.com', 'grievance@in.panasonic.com'),
    b('Voltas', ['voltas', 'tata voltas'], 'CPA_2019_WARRANTY', 'voltas.com', 'vcare@voltas.com', 'grievance@voltas.com'),
    b('Daikin', ['daikin', 'daikin india'], 'CPA_2019_WARRANTY', 'daikinindia.com', 'customerservice@daikinindia.com', 'grievance@daikinindia.com'),
    b('Blue Star', ['blue star', 'bluestar'], 'CPA_2019_WARRANTY', 'bluestarindia.com', 'customerservice@bluestarindia.com', 'grievance@bluestarindia.com'),
    b('Whirlpool', ['whirlpool', 'whirlpool india'], 'CPA_2019_WARRANTY', 'whirlpoolindia.com', 'helpdesk@whirlpool.com', 'grievance_india@whirlpool.com'),
    b('Bosch', ['bosch', 'bosch home'], 'CPA_2019_WARRANTY', 'bosch-home.in', 'service.in@bosch-home.com', 'grievance.in@bosch-home.com'),
    b('IFB', ['ifb', 'ifb appliances'], 'CPA_2019_WARRANTY', 'ifbappliances.com', 'customerservice@ifbglobal.com', 'grievance@ifbglobal.com'),
    b('Siemens', ['siemens', 'siemens home'], 'CPA_2019_WARRANTY', 'siemens-home.bsh-group.in', 'service.in@siemens-home.com', 'grievance.in@siemens-home.com'),
    b('Dyson', ['dyson', 'dyson india'], 'CPA_2019_WARRANTY', 'dyson.in', 'ask@dyson.in', 'grievance@dyson.in'),
    b('Philips', ['philips', 'philips india'], 'CPA_2019_WARRANTY', 'philips.co.in', 'consumercare.india@philips.com', 'grievance.india@philips.com'),
    b('Havells', ['havells', 'havells india'], 'CPA_2019_WARRANTY', 'havells.com', 'customercare@havells.com', 'grievance@havells.com'),
    b('Crompton', ['crompton', 'crompton greaves'], 'CPA_2019_WARRANTY', 'crompton.co.in', 'consumercare@crompton.co.in', 'grievance@crompton.co.in'),
    b('Bajaj Electricals', ['bajaj', 'bajaj electricals'], 'CPA_2019_WARRANTY', 'bajajelectricals.com', 'consumercare@bajajelectricals.com', 'grievance@bajajelectricals.com'),
    b('Orient Electric', ['orient', 'orient electric'], 'CPA_2019_WARRANTY', 'orientelectric.com', 'customer.connect@orientelectric.com', 'grievance@orientelectric.com'),
    b('Eureka Forbes', ['eureka forbes', 'aquaguard'], 'CPA_2019_WARRANTY', 'eurekaforbes.com', 'deepa.customercare@eurekaforbes.com', 'grievance@eurekaforbes.com'),
    b('Kent RO', ['kent', 'kent ro'], 'CPA_2019_WARRANTY', 'kent.co.in', 'service@kent.co.in', 'grievance@kent.co.in'),
    b('Sony', ['sony', 'sony india'], 'CPA_2019_WARRANTY', 'sony.co.in', 'sonyindia.care@sony.com', 'grievance.india@sony.com'),
    b('Xiaomi', ['xiaomi', 'mi', 'redmi'], 'CPA_2019_WARRANTY', 'mi.com', 'service.in@xiaomi.com', 'grievance.in@xiaomi.com'),
    b('OnePlus', ['oneplus', 'one plus'], 'CPA_2019_WARRANTY', 'oneplus.in', 'onepluscare@oneplus.com', 'grievance.in@oneplus.com'),
    b('Apple', ['apple', 'apple india', 'iphone', 'macbook'], 'CPA_2019_WARRANTY', 'apple.com', 'india_support@apple.com', 'grievance.in@apple.com'),
    b('Dell', ['dell', 'dell india'], 'CPA_2019_WARRANTY', 'dell.com', 'india_support@dell.com', 'grievance_india@dell.com'),
    b('HP', ['hp', 'hp india', 'hewlett packard'], 'CPA_2019_WARRANTY', 'hp.com', 'in.support@hp.com', 'grievance.in@hp.com'),
    b('Lenovo', ['lenovo', 'lenovo india'], 'CPA_2019_WARRANTY', 'lenovo.com', 'lenovocare@lenovo.com', 'grievance.in@lenovo.com'),
    b('Asus', ['asus', 'asus india'], 'CPA_2019_WARRANTY', 'asus.com', 'rc_india@asus.com', 'grievance_in@asus.com'),
    b('Acer', ['acer', 'acer india'], 'CPA_2019_WARRANTY', 'acer.com', 'ail.easycare@acer.com', 'grievance.in@acer.com'),
    b('Realme', ['realme', 'realme india'], 'CPA_2019_WARRANTY', 'realme.com', 'service@realme.com', 'grievance.in@realme.com'),
    b('Vivo', ['vivo', 'vivo india'], 'CPA_2019_WARRANTY', 'vivo.com', 'vcare@vivoglobal.com', 'grievance@vivoglobal.com'),
    b('Oppo', ['oppo', 'oppo india'], 'CPA_2019_WARRANTY', 'oppo.com', 'support.in@oppo.com', 'grievance.in@oppo.com'),
    b('Nothing', ['nothing', 'nothing india', 'cmf'], 'CPA_2019_WARRANTY', 'nothing.tech', 'support.india@nothing.tech', 'grievance.in@nothing.tech'),
    b('boAt', ['boat', 'boat lifestyle', 'imagine marketing'], 'CPA_2019_WARRANTY', 'boat-lifestyle.com', 'info@imaginemarketingindia.com', 'grievance@imaginemarketingindia.com'),
    b('TCL', ['tcl', 'tcl india'], 'CPA_2019_WARRANTY', 'tcl.com', 'indiasupport@tcl.com', 'grievance.in@tcl.com'),

    // 3. E-Commerce, Quick-Comm, Travel & D2C (ECOMMERCE_RULES_2020 — 45)
    b('Amazon', ['amazon', 'amazon india', 'amazon.in', 'amzn'], 'ECOMMERCE_RULES_2020', 'amazon.in', 'grievance-officer@amazon.in', 'cs-reply@amazon.in'),
    b('Flipkart', ['flipkart', 'fk', 'flipkart.com'], 'ECOMMERCE_RULES_2020', 'flipkart.com', 'grievance.officer@flipkart.com', 'cs@flipkart.com'),
    b('Swiggy', ['swiggy', 'swiggy instamart', 'instamart'], 'ECOMMERCE_RULES_2020', 'swiggy.in', 'grievances@swiggy.in', 'support@swiggy.in'),
    b('Zomato', ['zomato', 'zomato gold'], 'ECOMMERCE_RULES_2020', 'zomato.com', 'grievance@zomato.com', 'order@zomato.com'),
    b('Blinkit', ['blinkit', 'grofers'], 'ECOMMERCE_RULES_2020', 'blinkit.com', 'grievance.officer@blinkit.com', 'info@blinkit.com'),
    b('Zepto', ['zepto', 'zeptonow'], 'ECOMMERCE_RULES_2020', 'zeptonow.com', 'grievance.officer@zeptonow.com', 'support@zeptonow.com'),
    b('BigBasket', ['bigbasket', 'big basket', 'bbnow'], 'ECOMMERCE_RULES_2020', 'bigbasket.com', 'grievanceofficer@bigbasket.com', 'customerservice@bigbasket.com'),
    b('JioMart', ['jiomart', 'jio mart'], 'ECOMMERCE_RULES_2020', 'jiomart.com', 'grievance.officer@jiomart.com', 'cs@jiomart.com'),
    b('Myntra', ['myntra'], 'ECOMMERCE_RULES_2020', 'myntra.com', 'grievance.officer@myntra.com', 'support@myntra.com'),
    b('Ajio', ['ajio', 'reliance ajio'], 'ECOMMERCE_RULES_2020', 'ajio.com', 'grievance.officer@ajio.com', 'customercare@ajio.com'),
    b('Meesho', ['meesho'], 'ECOMMERCE_RULES_2020', 'meesho.com', 'grievance@meesho.com', 'help@meesho.com'),
    b('Nykaa', ['nykaa'], 'ECOMMERCE_RULES_2020', 'nykaa.com', 'grievance@nykaa.com', 'support@nykaa.com'),
    b('Tata Cliq', ['tata cliq', 'tatacliq'], 'ECOMMERCE_RULES_2020', 'tatacliq.com', 'grievance@tatacliq.com', 'hello@tatacliq.com'),
    b('Reliance Digital', ['reliance digital'], 'ECOMMERCE_RULES_2020', 'reliancedigital.in', 'reliancedigital@ril.com', 'grievance@reliancedigital.in'),
    b('Vijay Sales', ['vijay sales', 'vijaysales'], 'ECOMMERCE_RULES_2020', 'vijaysales.com', 'care@vijaysales.com', 'grievance@vijaysales.com'),
    b('MakeMyTrip', ['makemytrip', 'mmt'], 'ECOMMERCE_RULES_2020', 'makemytrip.com', 'grievanceofficer@makemytrip.com', 'nodalofficer@makemytrip.com'),
    b('Goibibo', ['goibibo'], 'ECOMMERCE_RULES_2020', 'goibibo.com', 'grievance@goibibo.com', 'nodalofficer@goibibo.com'),
    b('Cleartrip', ['cleartrip'], 'ECOMMERCE_RULES_2020', 'cleartrip.com', 'grievance@cleartrip.com', 'support@cleartrip.com'),
    b('EaseMyTrip', ['easemytrip', 'emt'], 'ECOMMERCE_RULES_2020', 'easemytrip.com', 'grievance@easemytrip.com', 'care@easemytrip.com'),
    b('Yatra', ['yatra', 'yatra.com'], 'ECOMMERCE_RULES_2020', 'yatra.com', 'grievance@yatra.com', 'support@yatra.com'),
    b('Ixigo', ['ixigo'], 'ECOMMERCE_RULES_2020', 'ixigo.com', 'grievance@ixigo.com', 'support@ixigo.com'),
    b('IRCTC', ['irctc'], 'ECOMMERCE_RULES_2020', 'irctc.co.in', 'care@irctc.co.in', 'etickets@irctc.co.in'),
    b('RedBus', ['redbus', 'red bus'], 'ECOMMERCE_RULES_2020', 'redbus.in', 'grievance@redbus.in', 'support@redbus.in'),
    b('AbhiBus', ['abhibus', 'abhi bus'], 'ECOMMERCE_RULES_2020', 'abhibus.com', 'grievance@abhibus.com', 'support@abhibus.com'),
    b('Ola', ['ola', 'ola cabs', 'ola electric'], 'ECOMMERCE_RULES_2020', 'olacabs.com', 'grievance@olacabs.com', 'support@olacabs.com'),
    b('Uber', ['uber', 'uber india'], 'ECOMMERCE_RULES_2020', 'uber.com', 'grievance-officer-india@uber.com', 'support@uber.com'),
    b('Rapido', ['rapido'], 'ECOMMERCE_RULES_2020', 'rapido.bike', 'grievance@rapido.bike', 'shoutout@rapido.bike'),
    b('BookMyShow', ['bookmyshow', 'bms'], 'ECOMMERCE_RULES_2020', 'bookmyshow.com', 'grievance@bookmyshow.com', 'helpdesk@bookmyshow.com'),
    b('District', ['district', 'zomato district'], 'ECOMMERCE_RULES_2020', 'district.in', 'grievance@district.in', 'support@district.in'),
    b('Urban Company', ['urban company', 'urbanclap'], 'ECOMMERCE_RULES_2020', 'urbancompany.com', 'grievance@urbancompany.com', 'help@urbancompany.com'),
    b('Lenskart', ['lenskart'], 'ECOMMERCE_RULES_2020', 'lenskart.com', 'grievance@lenskart.com', 'support@lenskart.com'),
    b('FirstCry', ['firstcry', 'first cry'], 'ECOMMERCE_RULES_2020', 'firstcry.com', 'grievance@firstcry.com', 'customercare@firstcry.com'),
    b('Pepperfry', ['pepperfry'], 'ECOMMERCE_RULES_2020', 'pepperfry.com', 'grievance@pepperfry.com', 'cs@pepperfry.com'),
    b('Urban Ladder', ['urban ladder', 'urbanladder'], 'ECOMMERCE_RULES_2020', 'urbanladder.com', 'grievance@urbanladder.com', 'hello@urbanladder.com'),
    b('Wakefit', ['wakefit'], 'ECOMMERCE_RULES_2020', 'wakefit.co', 'grievance@wakefit.co', 'support@wakefit.co'),
    b('Mamaearth', ['mamaearth', 'honasa'], 'ECOMMERCE_RULES_2020', 'mamaearth.in', 'grievance@mamaearth.in', 'care@mamaearth.in'),
    b('Sugar Cosmetics', ['sugar', 'sugar cosmetics'], 'ECOMMERCE_RULES_2020', 'sugarcosmetics.com', 'grievance@sugarcosmetics.com', 'hello@sugarcosmetics.com'),
    b('Purplle', ['purplle'], 'ECOMMERCE_RULES_2020', 'purplle.com', 'grievance@purplle.com', 'customercare@purplle.com'),
    b('Snapdeal', ['snapdeal'], 'ECOMMERCE_RULES_2020', 'snapdeal.com', 'grievance@snapdeal.com', 'help@snapdeal.com'),
    b('Decathlon India', ['decathlon'], 'ECOMMERCE_RULES_2020', 'decathlon.in', 'grievance.india@decathlon.com', 'care.india@decathlon.com'),
    b('Puma India', ['puma'], 'ECOMMERCE_RULES_2020', 'puma.com', 'grievance-in@puma.com', 'customercareindia@puma.com'),
    b('Nike India', ['nike'], 'ECOMMERCE_RULES_2020', 'nike.com', 'grievance.india@nike.com', 'service.india@nike.com'),
    b('Adidas India', ['adidas'], 'ECOMMERCE_RULES_2020', 'adidas.co.in', 'grievance.india@adidas.com', 'service@onlineshop.adidas.co.in'),
    b('Cult.fit', ['cultfit', 'cult.fit', 'curefit'], 'ECOMMERCE_RULES_2020', 'cult.fit', 'grievance@cult.fit', 'hello@cult.fit'),
    b('PharmEasy', ['pharmeasy', 'pharm easy'], 'ECOMMERCE_RULES_2020', 'pharmeasy.in', 'grievance@pharmeasy.in', 'care@pharmeasy.in'),

    // 4. Telecom, Broadband & DTH (TRAI_TELECOM — 15)
    b('Airtel', ['airtel', 'bharti airtel', 'airtel fiber', 'airtel xstream'], 'TRAI_TELECOM', 'airtel.in', '121@airtel.com', 'nodalofficer.del@airtel.com', 'appellate.del@airtel.com'),
    b('Jio', ['jio', 'reliance jio', 'jiofiber', 'jio fiber'], 'TRAI_TELECOM', 'jio.com', 'care@jio.com', 'nodalofficer@jio.com', 'appellate@jio.com'),
    b('Vi', ['vi', 'vodafone', 'vodafone idea', 'idea'], 'TRAI_TELECOM', 'myvi.in', 'customercare@vodafoneidea.com', 'nodalofficer@vodafoneidea.com', 'appellate@vodafoneidea.com'),
    b('BSNL', ['bsnl', 'bharat sanchar'], 'TRAI_TELECOM', 'bsnl.co.in', 'portalhelpdesk@bsnl.co.in', 'nodalofficer@bsnl.co.in', 'appellate@bsnl.co.in'),
    b('MTNL', ['mtnl'], 'TRAI_TELECOM', 'mtnl.in', 'customercare@mtnl.in', 'nodalofficer@mtnl.in', 'appellate@mtnl.in'),
    b('ACT Fibernet', ['act', 'act fibernet', 'act broadband'], 'TRAI_TELECOM', 'actcorp.in', 'helpdesk@actcorp.in', 'nodalofficer@actcorp.in', 'appellate@actcorp.in'),
    b('Hathway', ['hathway', 'hathway broadband'], 'TRAI_TELECOM', 'hathway.com', 'helpdesk@hathway.net', 'nodalofficer@hathway.net', 'appellate@hathway.net'),
    b('Excitel', ['excitel', 'excitel broadband'], 'TRAI_TELECOM', 'excitel.com', 'helpdesk@excitel.com', 'nodalofficer@excitel.com'),
    b('Tata Play', ['tata play', 'tatasky', 'tata sky'], 'TRAI_TELECOM', 'tataplay.com', 'help@tataplay.com', 'nodalofficer@tataplay.com', 'appellate@tataplay.com'),
    b('Tata Play Fiber', ['tata play fiber'], 'TRAI_TELECOM', 'tataplayfiber.com', 'care@tataplayfiber.com', 'nodalofficer@tataplayfiber.com'),
    b('Dish TV', ['dish tv', 'dishtv'], 'TRAI_TELECOM', 'dishtv.in', 'customercare@dishtv.in', 'nodalofficer@dishtv.in'),
    b('d2h', ['d2h', 'videocon d2h'], 'TRAI_TELECOM', 'd2h.com', 'customercare@d2h.com', 'nodalofficer@d2h.com'),
    b('Sun Direct', ['sun direct', 'sundirect'], 'TRAI_TELECOM', 'sundirect.in', 'customercare@sundirect.in', 'nodalofficer@sundirect.in'),
    b('You Broadband', ['you broadband'], 'TRAI_TELECOM', 'youbroadband.in', 'customercare@youbroadband.in', 'nodalofficer@youbroadband.in'),
    b('Spectra', ['spectra', 'spectranet'], 'TRAI_TELECOM', 'spectra.co', 'care@spectra.co', 'nodalofficer@spectra.co'),

    // 5. Banking, Cards, UPI & Fintech (RBI_OMBUDSMAN — 40)
    b('HDFC Bank', ['hdfc', 'hdfc bank', 'hdfc card', 'hdfc credit card'], 'RBI_OMBUDSMAN', 'hdfcbank.com', 'grievance.redressal@hdfcbank.com', 'pno@hdfcbank.com'),
    b('ICICI Bank', ['icici', 'icici bank', 'icici card'], 'RBI_OMBUDSMAN', 'icicibank.com', 'headservicequality@icicibank.com', 'pno@icicibank.com'),
    b('SBI', ['sbi', 'state bank of india', 'state bank'], 'RBI_OMBUDSMAN', 'sbi.co.in', 'customercare@sbi.co.in', 'gm.customer@sbi.co.in'),
    b('SBI Card', ['sbi card', 'sbi credit card'], 'RBI_OMBUDSMAN', 'sbicard.com', 'nodalofficer@sbicard.com', 'principalnodalofficer@sbicard.com'),
    b('Axis Bank', ['axis', 'axis bank', 'axis card'], 'RBI_OMBUDSMAN', 'axisbank.com', 'nodal.officer@axisbank.com', 'pno@axisbank.com'),
    b('Kotak Mahindra Bank', ['kotak', 'kotak bank', 'kotak 811'], 'RBI_OMBUDSMAN', 'kotak.com', 'nodalofficer@kotak.com', 'pno@kotak.com'),
    b('IndusInd Bank', ['indusind', 'indusind bank'], 'RBI_OMBUDSMAN', 'indusind.com', 'nodal.officer@indusind.com', 'pno@indusind.com'),
    b('Yes Bank', ['yes bank', 'yesbank'], 'RBI_OMBUDSMAN', 'yesbank.in', 'nodalofficer@yesbank.in', 'principal.nodalofficer@yesbank.in'),
    b('IDFC First Bank', ['idfc', 'idfc first', 'idfc bank'], 'RBI_OMBUDSMAN', 'idfcfirstbank.com', 'nodalofficer@idfcfirstbank.com', 'pno@idfcfirstbank.com'),
    b('Punjab National Bank', ['pnb', 'punjab national bank'], 'RBI_OMBUDSMAN', 'pnbindia.in', 'care@pnb.co.in', 'pno@pnb.co.in'),
    b('Bank of Baroda', ['bob', 'bank of baroda'], 'RBI_OMBUDSMAN', 'bankofbaroda.in', 'gm.ops@bankofbaroda.com', 'pno@bankofbaroda.com'),
    b('Canara Bank', ['canara', 'canara bank'], 'RBI_OMBUDSMAN', 'canarabank.com', 'hosgr@canarabank.com', 'pno@canarabank.com'),
    b('Union Bank of India', ['union bank', 'ubi'], 'RBI_OMBUDSMAN', 'unionbankofindia.co.in', 'customercare@unionbankofindia.bank', 'pno@unionbankofindia.bank'),
    b('Indian Bank', ['indian bank'], 'RBI_OMBUDSMAN', 'indianbank.in', 'customercare@indianbank.co.in', 'pno@indianbank.co.in'),
    b('Federal Bank', ['federal', 'federal bank'], 'RBI_OMBUDSMAN', 'federalbank.co.in', 'support@federalbank.co.in', 'pno@federalbank.co.in'),
    b('RBL Bank', ['rbl', 'rbl bank'], 'RBI_OMBUDSMAN', 'rblbank.com', 'nodalofficer@rblbank.com', 'principalnodalofficer@rblbank.com'),
    b('AU Small Finance Bank', ['au bank', 'au small finance'], 'RBI_OMBUDSMAN', 'aubank.in', 'customercare@aubank.in', 'pno@aubank.in'),
    b('Standard Chartered India', ['standard chartered', 'scb'], 'RBI_OMBUDSMAN', 'sc.com', 'customer.care@sc.com', 'principal.nodalofficer@sc.com'),
    b('HSBC India', ['hsbc', 'hsbc india'], 'RBI_OMBUDSMAN', 'hsbc.co.in', 'grievance.officer@hsbc.co.in', 'pno@hsbc.co.in'),
    b('American Express India', ['amex', 'american express'], 'RBI_OMBUDSMAN', 'americanexpress.com', 'nodalofficerindia@aexp.com', 'pnoindia@aexp.com'),
    b('OneCard', ['onecard', 'one card', 'fpl technologies'], 'RBI_OMBUDSMAN', 'getonecard.app', 'grievance@getonecard.app', 'nodal@getonecard.app'),
    b('Slice', ['slice', 'slice card'], 'RBI_OMBUDSMAN', 'sliceit.com', 'grievance@sliceit.com', 'nodal@sliceit.com'),
    b('Uni Cards', ['uni', 'uni card'], 'RBI_OMBUDSMAN', 'uni.cards', 'grievance@uni.cards', 'nodal@uni.cards'),
    b('Paytm', ['paytm', 'paytm upi', 'paytm payments'], 'RBI_OMBUDSMAN', 'paytm.com', 'grievance@paytm.com', 'nodalofficer@paytm.com'),
    b('PhonePe', ['phonepe', 'phone pe'], 'RBI_OMBUDSMAN', 'phonepe.com', 'grievance@phonepe.com', 'nodalofficer@phonepe.com'),
    b('Google Pay', ['google pay', 'gpay', 'g pay'], 'RBI_OMBUDSMAN', 'pay.google.com', 'support-in@google.com', 'grievance-officer-in@google.com'),
    b('Amazon Pay', ['amazon pay', 'amazonpay'], 'RBI_OMBUDSMAN', 'amazonpay.in', 'grievance@amazonpay.in', 'nodalofficer@amazonpay.in'),
    b('CRED', ['cred', 'cred pay'], 'RBI_OMBUDSMAN', 'cred.club', 'grievance@cred.club', 'nodalofficer@cred.club'),
    b('BHIM', ['bhim', 'bhim upi', 'npci'], 'RBI_OMBUDSMAN', 'bhimupi.org.in', 'grievance@npci.org.in', 'nodalofficer@npci.org.in'),
    b('MobiKwik', ['mobikwik'], 'RBI_OMBUDSMAN', 'mobikwik.com', 'grievance@mobikwik.com', 'nodalofficer@mobikwik.com'),
    b('Freecharge', ['freecharge'], 'RBI_OMBUDSMAN', 'freecharge.in', 'grievance@freecharge.com', 'nodalofficer@freecharge.com'),
    b('Razorpay', ['razorpay'], 'RBI_OMBUDSMAN', 'razorpay.com', 'grievance@razorpay.com', 'nodalofficer@razorpay.com'),
    b('Cashfree', ['cashfree'], 'RBI_OMBUDSMAN', 'cashfree.com', 'grievance@cashfree.com', 'nodalofficer@cashfree.com'),
    b('Bajaj Finserv', ['bajaj finserv', 'bajaj finance'], 'RBI_OMBUDSMAN', 'bajajfinserv.in', 'grievanceredressalteam@bajajfinserv.in', 'nodalofficer@bajajfinserv.in'),
    b('Tata Capital', ['tata capital'], 'RBI_OMBUDSMAN', 'tatacapital.com', 'customercare@tatacapital.com', 'pno@tatacapital.com'),
    b('Aditya Birla Finance', ['aditya birla finance', 'abfl'], 'RBI_OMBUDSMAN', 'adityabirlacapital.com', 'grievance.finance@adityabirlacapital.com', 'nodalofficer@adityabirlacapital.com'),
    b('Navi', ['navi', 'navi finserv'], 'RBI_OMBUDSMAN', 'navi.com', 'grievance@navi.com', 'nodalofficer@navi.com'),
    b('Groww', ['groww'], 'RBI_OMBUDSMAN', 'groww.in', 'grievance@groww.in', 'nodalofficer@groww.in'),
    b('Zerodha', ['zerodha', 'kite'], 'RBI_OMBUDSMAN', 'zerodha.com', 'grievances@zerodha.com', 'nodalofficer@zerodha.com'),
    b('PayU', ['payu', 'payu india'], 'RBI_OMBUDSMAN', 'payu.in', 'grievance@payu.in', 'nodalofficer@payu.in'),
  ];

  await prisma.brandNodalOfficer.deleteMany({});
  await prisma.brandNodalOfficer.createMany({ data: brands });

  console.log(`Seeded ${playbooks.length} legal playbooks and ${brands.length} Indian brands.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
