import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Scale, Clock } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms & Conditions | Twining by Amoura Labs",
  description: "The rules for using Twining: accounts, credits and call charges, refunds, host earnings and withdrawals.",
};

const SUPPORT_EMAIL = "twining.app@gmail.com";

export default function TermsAndConditionsPage() {
  return (
    <div className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto">
      <div className="space-y-6 pb-8 border-b border-white/5 mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#fa48ab]/10 border border-[#fa48ab]/15 text-[#fa48ab] text-xs font-semibold uppercase">
          <Scale className="w-3.5 h-3.5" />
          Legal Agreement
        </div>
        <h1 className="font-heading font-black text-4xl sm:text-5xl tracking-tight text-white">Terms & Conditions</h1>
        <div className="flex items-center gap-2 text-xs text-white/40">
          <Clock className="w-3.5 h-3.5" />
          <span>Last Updated: December 10, 2026</span>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <span>Twining app by Amoura Labs LLP</span>
        </div>
      </div>

      <div className="space-y-8 text-white/70 leading-relaxed text-sm">
        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">1. About these terms</h2>
          <p>
            These terms are an agreement between you and Amoura Labs LLP (&ldquo;we&rdquo;, &ldquo;us&rdquo;), which
            runs the Twining app and amouralabs.com. By creating an account or using Twining, you agree to these terms
            and to our <Link href="/privacy" className="text-[#fa48ab] hover:underline">Privacy Policy</Link>. If you do
            not agree, do not use Twining.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">2. Who can use Twining</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>You must be at least 18 years old.</li>
            <li>You log in with your own mobile number and a one-time password; one account per person.</li>
            <li>Your profile details must be true, and you are responsible for activity on your account.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">3. Community guidelines</h2>
          <p>Twining is for respectful conversations. You must not:</p>
          <ul className="list-disc pl-5 space-y-2">
            <li>harass, threaten, abuse or use hate speech against anyone;</li>
            <li>show or share nudity, sexual content or anything illegal on calls or in chat;</li>
            <li>involve anyone under 18 in any way (see our <Link href="/child-safety" className="text-[#fa48ab] hover:underline">child safety standards</Link>);</li>
            <li>scam, impersonate others, or ask other users for money or payments outside the app;</li>
            <li>record other users without their consent, or use bots, scripts or fake accounts;</li>
            <li>try to manipulate call time, earnings or payments.</li>
          </ul>
          <p>You can block and report anyone in the app. We review reports and act on them.</p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">4. Credits and call charges</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Calls are paid with credits that you buy in the app. 4 credits cost ₹1.</li>
            <li>
              Only the caller pays: 16 credits (₹4) per minute for voice calls and 80 credits (₹20) per minute for video
              calls. Each started minute is charged as a full minute.
            </li>
            <li>Calls that are not answered or do not connect are free. Chat messages are free.</li>
            <li>When your credits run out, the app warns you and the call ends.</li>
            <li>
              Credits can only be used for calls on Twining. They have no cash value, cannot be withdrawn or
              transferred, and are not lost over time while your account is active.
            </li>
            <li>We may change prices; new prices are shown in the app before they apply.</li>
          </ul>
        </section>

        <section id="refunds" className="space-y-4 scroll-mt-24">
          <h2 className="font-heading font-bold text-xl text-white">5. Payments, refunds and cancellations</h2>
          <p>
            Payments are processed by Razorpay. Credits are added to your wallet as soon as your payment succeeds, so a
            completed purchase cannot be cancelled.
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <span className="text-white">Money deducted but no credits:</span> if your payment succeeded but credits
              did not appear, our system adds them automatically. If they are still missing after 24 hours, email us
              with your registered phone number and the payment reference.
            </li>
            <li>
              <span className="text-white">Failed or double payments:</span> if money was deducted for a payment that
              failed, or you were charged twice for one purchase, the amount is refunded to your original payment
              method, usually within 5 to 7 working days.
            </li>
            <li>
              <span className="text-white">Credits already bought:</span> purchased credits are not refundable, except
              where we confirm a technical error on our side or the law requires a refund.
            </li>
            <li>
              <span className="text-white">Account deletion or suspension:</span> unused credits are not refunded when
              you delete your account, or when we suspend it for breaking these terms.
            </li>
          </ul>
          <p>
            To ask for a refund, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#fa48ab] hover:underline">{SUPPORT_EMAIL}</a> within 7
            days of the payment, with your registered phone number, the payment date and amount, and the payment
            reference if you have it. Approved refunds go back to the original payment method, usually within 5 to 7
            working days.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">6. Hosts and earnings</h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              Any user can apply to become a host from Earn Money in the app. Applications are reviewed by our team, who
              may approve or reject them. Only approved hosts earn.
            </li>
            <li>
              Approved hosts earn coins worth 30% of the charge for each call they receive (4 coins = ₹1). Coins are kept
              separate from wallet credits and cannot be spent on calls.
            </li>
            <li>
              Hosts can withdraw coins from 400 coins (₹100), one request at a time, to the bank account or UPI ID
              verified with us. Our team reviews each request and pays it, or rejects it with a reason and returns the
              coins.
            </li>
            <li>Changes to your bank account or UPI ID are applied only after our team approves them.</li>
            <li>
              We may hold or cancel earnings and withdrawals linked to fraud, fake calls or breaking these terms.
            </li>
            <li>
              Hosts are independent users, not our employees. You are responsible for taxes on your earnings; we may
              deduct tax at source where the law requires it.
            </li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">7. Suspension and account deletion</h2>
          <p>
            We may suspend or remove accounts that break these terms or the law, or put other users at risk. You can
            delete your account at any time, as explained on our{" "}
            <Link href="/delete-account" className="text-[#fa48ab] hover:underline">account deletion page</Link>.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">8. Our responsibility</h2>
          <p>
            Twining connects you with other users; we are not responsible for what other users say or do. We work to
            keep the service running, but calls may sometimes drop or fail because of network conditions. To the extent
            the law allows, our total liability to you is limited to the amount you paid us in the 3 months before the
            claim.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">9. Governing law</h2>
          <p>
            These terms are governed by the laws of India. Disputes are subject to the courts at Hyderabad, Telangana.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading font-bold text-xl text-white">10. Changes and contact</h2>
          <p>
            We may update these terms as Twining changes; the date at the top shows the latest version, and using
            Twining after an update means you accept it. For questions, email{" "}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#fa48ab] hover:underline">{SUPPORT_EMAIL}</a>.
          </p>
        </section>
      </div>
    </div>
  );
}
