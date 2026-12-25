import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(
  { connectionString: process.env.DATABASE_URL },
  { schema: 'haqdesk' },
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

  const brands = [
    {
      brandName: 'IndiGo',
      aliases: ['indigo', 'interglobe', '6e', 'indigo airlines'],
      sectorCode: 'DGCA_CAR',
      officialDomain: 'goindigo.in',
      grievanceEmail: 'customer.relations@goindigo.in',
      nodalEmail: 'nodalofficer@goindigo.in',
      appellateEmail: 'appellateauthority@goindigo.in',
    },
    {
      brandName: 'Air India',
      aliases: ['air india', 'airindia', 'ai'],
      sectorCode: 'DGCA_CAR',
      officialDomain: 'airindia.com',
      grievanceEmail: 'contactus@airindia.com',
      nodalEmail: 'nodalofficer@airindia.com',
      appellateEmail: 'appellate.authority@airindia.com',
    },
    {
      brandName: 'Amazon',
      aliases: ['amazon', 'amazon india', 'amazon.in', 'amzn'],
      sectorCode: 'ECOMMERCE_RULES_2020',
      officialDomain: 'amazon.in',
      grievanceEmail: 'grievance-officer@amazon.in',
      nodalEmail: 'cs-reply@amazon.in',
      appellateEmail: null,
    },
    {
      brandName: 'Flipkart',
      aliases: ['flipkart', 'fk', 'flipkart.com'],
      sectorCode: 'ECOMMERCE_RULES_2020',
      officialDomain: 'flipkart.com',
      grievanceEmail: 'grievance.officer@flipkart.com',
      nodalEmail: 'cs@flipkart.com',
      appellateEmail: null,
    },
    {
      brandName: 'Swiggy',
      aliases: ['swiggy', 'swiggy instamart', 'instamart'],
      sectorCode: 'ECOMMERCE_RULES_2020',
      officialDomain: 'swiggy.in',
      grievanceEmail: 'grievances@swiggy.in',
      nodalEmail: 'support@swiggy.in',
      appellateEmail: null,
    },
    {
      brandName: 'Zepto',
      aliases: ['zepto', 'zeptonow'],
      sectorCode: 'ECOMMERCE_RULES_2020',
      officialDomain: 'zeptonow.com',
      grievanceEmail: 'grievance.officer@zeptonow.com',
      nodalEmail: 'support@zeptonow.com',
      appellateEmail: null,
    },
    {
      brandName: 'LG',
      aliases: ['lg', 'lg india', 'lg electronics'],
      sectorCode: 'CPA_2019_WARRANTY',
      officialDomain: 'lg.com',
      grievanceEmail: 'serviceindia@lge.com',
      nodalEmail: 'lg.escalation@lge.com',
      appellateEmail: null,
    },
    {
      brandName: 'Samsung',
      aliases: ['samsung', 'samsung india'],
      sectorCode: 'CPA_2019_WARRANTY',
      officialDomain: 'samsung.com',
      grievanceEmail: 'support.india@samsung.com',
      nodalEmail: 'nodal.india@samsung.com',
      appellateEmail: null,
    },
    {
      brandName: 'Airtel',
      aliases: ['airtel', 'bharti airtel', 'airtel fiber', 'airtel xstream'],
      sectorCode: 'TRAI_TELECOM',
      officialDomain: 'airtel.in',
      grievanceEmail: '121@airtel.com',
      nodalEmail: 'nodalofficer.del@airtel.com',
      appellateEmail: 'appellate.del@airtel.com',
    },
    {
      brandName: 'HDFC Bank',
      aliases: ['hdfc', 'hdfc bank', 'hdfc card', 'hdfc credit card'],
      sectorCode: 'RBI_OMBUDSMAN',
      officialDomain: 'hdfcbank.com',
      grievanceEmail: 'grievance.redressal@hdfcbank.com',
      nodalEmail: 'pno@hdfcbank.com',
      appellateEmail: null,
    },
  ];

  // Clear and re-seed starter brands idempotently
  await prisma.brandNodalOfficer.deleteMany({});
  await prisma.brandNodalOfficer.createMany({ data: brands });

  console.log(`Seeded ${playbooks.length} legal playbooks and ${brands.length} starter brands.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
