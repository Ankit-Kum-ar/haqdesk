export interface SampleComplaint {
  id: string;
  label: string;
  text: string;
}

export const SAMPLE_COMPLAINTS: SampleComplaint[] = [
  {
    id: "indigo-voucher",
    label: "IndiGo ₹8,400 Forced Voucher",
    text: "Bhai meri IndiGo flight cancel ho gayi 8400 rupay ki, woh cash refund ki jagah voucher force kar rahe hain",
  },
  {
    id: "amazon-defective",
    label: "Amazon ₹15,000 Defective Phone",
    text: "Amazon se 15000 ka phone mangwaya tha, screen defective aayi hai aur support bot return reject kar raha hai",
  },
  {
    id: "lg-ac-warranty",
    label: "LG AC Warranty Delay",
    text: "Mera LG AC warranty mein hai, 12 din se kharab pada hai aur technician visit baar baar cancel ho rahi hai",
  },
];
