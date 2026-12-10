import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy | Twining by Amoura Labs",
  description: "What personal data the Twining app collects, why, who it is shared with, and your choices.",
};

const SUPPORT_EMAIL = "twining.app@gmail.com";

export default function PrivacyPolicyPage() {
  return (
    <div className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="space-y-6 pb-8 border-b border-white/5 mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa48ab]/10 border border-[#fa48ab]/15 text-[#fa48ab] text-xs font-semibold uppercase">
          <ShieldCheck className="w-3.5 h-3.5" />
          Privacy Policy
        </div>
        <h1 className="font-heading font-black text-4xl sm:text-5xl tracking-tight text-white">Privacy Policy</h1>
        <div className="flex items-center gap-2 text-xs text-white/40">
          <Clock className="w-3.5 h-3.5" />
          <span>Last Updated: December 10, 2026</span>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <span>Twining app by Amoura Labs LLP</span>
        </div>
      </div>

      <div className="space-y-8 text-white/70 leading-relaxed text-sm">
        <section className="space-y-4">
          <p>
            This policy explains what personal data Amoura Labs LLP (&ldquo;we&rdquo;, &ldquo;us&rdquo;) collects when
            you use the Twining mobile app and the website amouralabs.com, why we collect it, who we share it with, and
            the choices you have. Twining is for adults aged 18 and over. We do not sell your personal data and we do
            not show advertising in the app.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">1. Information we collect</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="text-white">Account:</span> your mobile phone number, which we use to send you a
              one-time password (OTP) by SMS and to identify your account.
            </li>
            <li>
              <span className="text-white">Profile:</span> name, age, gender, city, language and preferences. Profile
              pictures are avatars chosen from the app; you cannot upload your own photos.
            </li>
            <li>
              <span className="text-white">Approximate location:</span> if you allow it, your device&apos;s approximate
              location, stored to about 1 km, to show people near you. Your location and distance are never shown to
              other users. The app does not use precise (GPS-level) location.
            </li>
            <li>
              <span className="text-white">Calls:</span> who called whom, when, call type (voice or video), how long
              it lasted and what it cost. We do not record, store or listen to the audio or video of your calls.
            </li>
            <li>
              <span className="text-white">Chat messages:</span> the text messages you send, so we can deliver them
              and show your conversations.
            </li>
            <li>
              <span className="text-white">Payments and wallet:</span> your credit purchases, credit balance and
              transactions. Payments are processed by Razorpay: we receive the order and payment reference and the
              amount, but your card, UPI or bank login details are handled by Razorpay, not stored by us.
            </li>
            <li>
              <span className="text-white">Hosts only:</span> if you apply to become a host, your legal name, date of
              birth, Aadhaar number, and bank account number with IFSC code and/or UPI ID, plus your earnings and
              withdrawal history. We use these to verify your identity and pay your earnings.
            </li>
            <li>
              <span className="text-white">Reports and feedback:</span> reports, reviews and bug reports you send us,
              including details of recent calls when you report misbehaviour.
            </li>
            <li>
              <span className="text-white">Technical data:</span> IP address and request logs on our servers, used to
              keep the service secure and fix problems.
            </li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">2. How we use your information</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>To create and secure your account, and log you in.</li>
            <li>To show your profile, help you discover people, and connect your calls and chats.</li>
            <li>To charge calls, keep your wallet balance and process credit purchases.</li>
            <li>To review host applications, calculate host earnings and pay withdrawals.</li>
            <li>To keep Twining safe: review reports, block or remove accounts, and prevent fraud and misuse.</li>
            <li>To answer your support requests and meet our legal obligations.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">3. What other users see</h2>
          <p>
            Other users can see your profile name, age, gender, city, language and avatar. They never see your phone
            number, your location, your wallet, or (for hosts) your identity and bank details.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">4. Who we share it with</h2>
          <p>We share personal data only with the services we need to run Twining, and only what they need:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li><span className="text-white">Razorpay</span>, to process payments.</li>
            <li><span className="text-white">Our SMS provider</span>, to send your login OTP to your phone number.</li>
            <li><span className="text-white">Cloud hosting providers</span> that run our servers, database and website.</li>
            <li>
              <span className="text-white">Banks and payment networks</span>, when we pay a host&apos;s withdrawal to
              their bank account or UPI ID.
            </li>
            <li>
              <span className="text-white">Authorities</span>, when the law requires it, for example in response to a
              valid legal request or to report child sexual abuse material.
            </li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">5. Security</h2>
          <p>
            Data between the app and our servers is sent over encrypted connections (HTTPS), and calls are encrypted in
            transit. On Android, screenshots and screen recording are blocked while you use the app. Access to host
            identity and bank details is limited to our admin team. No system is completely secure, but we work to
            protect your data.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">6. How long we keep it</h2>
          <p>
            We keep your data while your account is active. When you delete your account, it is hidden immediately and
            permanently deleted after 15 days, as described on our{" "}
            <Link href="/delete-account" className="text-[#fa48ab] hover:underline">account deletion page</Link>. We
            may keep some records longer where the law requires it, for example payment and tax records, and reports
            other users made about you are kept for safety without being linked to your account.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">7. Your choices and rights</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Edit your profile at any time in the app.</li>
            <li>Turn off location access in your phone&apos;s settings; Nearby will then not work.</li>
            <li>Block or report other users from the app.</li>
            <li>
              Delete your account in the app (Profile &gt; Settings &gt; Delete Account) or by email, as explained on
              our <Link href="/delete-account" className="text-[#fa48ab] hover:underline">account deletion page</Link>.
            </li>
            <li>Ask us for a copy of your data, or to correct it, by emailing us.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">8. Children</h2>
          <p>
            Twining is only for adults aged 18 and over. We do not knowingly collect data from anyone under 18 and we
            remove such accounts when we find them. See our{" "}
            <Link href="/child-safety" className="text-[#fa48ab] hover:underline">child safety standards</Link>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">9. Changes to this policy</h2>
          <p>
            We may update this policy as Twining changes. We will change the date at the top, and tell you in the app
            about significant changes.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">10. Contact and grievances</h2>
          <p>
            For privacy questions, data requests or complaints, contact our Grievance Officer. We acknowledge
            complaints within 24 hours and aim to resolve them within 15 days.
          </p>
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 text-white/90 space-y-1">
            <p className="font-semibold">Grievance Officer, Amoura Labs LLP</p>
            <p className="text-xs text-white/50">
              Email:{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#fa48ab] hover:underline">{SUPPORT_EMAIL}</a>
            </p>
            <p className="text-xs text-white/50">
              Address: Syno.41-13, Khanamet Serlingampally Kondapur, Rangareddy, Telangana 500084, India
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
