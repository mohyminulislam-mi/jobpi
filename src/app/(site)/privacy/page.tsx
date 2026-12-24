import type { Metadata } from 'next';
import Link from 'next/link';
import { TextPage } from '@/components/site/TextPage';
import { SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'jobpi.com.bd কোন তথ্য রাখে, কেন রাখে, কে দেখতে পায়, আর কীভাবে মুছে ফেলবে।',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <TextPage
      label="Privacy"
      title="Privacy Policy"
      subtitle="কোন তথ্য রাখি, কেন রাখি, আর কে দেখতে পায়।"
      updated="২৪ ডিসেম্বর ২০২৬"
      sections={[
        {
          title: 'আমরা যা রাখি',
          body: (
            <ul>
              <li>Account: নাম, mobile, email, আর encrypted (hash করা) password।</li>
              <li>Diploma profile: technology, institute, semester / পাশের সাল, CGPA, skill, BTEB roll ও registration, ছবি — তুমি যা দাও।</li>
              <li>Application, message, saved job, feed post, review আর report।</li>
              <li>Ask AI-তে লেখা প্রশ্ন আর উত্তর।</li>
              <li>নিরাপত্তার জন্য login session-এর device আর IP।</li>
              <li>Employer হলে company-র তথ্য, document আর payment-এর হিসাব। Card number আমরা রাখি না।</li>
            </ul>
          ),
        },
        {
          title: 'কেন রাখি',
          body: <p>তোমার জন্য মানানসই চাকরি দেখাতে, application পাঠাতে, deadline মনে করাতে, আর ভুয়া account ও প্রতারণা ঠেকাতে।</p>,
        },
        {
          title: 'কে দেখতে পায়',
          body: (
            <ul>
              <li>তুমি যে company-তে apply করো, তারা তোমার application-এর profile আর যোগাযোগের তথ্য দেখে।</li>
              <li>
                Public profile কে দেখবে তা <Link href="/settings">Settings → Privacy</Link> থেকে ঠিক করা যায়।
              </li>
              <li>Report করলে company তোমার নাম দেখে না, শুধু admin দেখে।</li>
            </ul>
          ),
        },
        {
          title: 'অন্য service',
          body: (
            <ul>
              <li>ছবি আর file রাখতে Cloudinary।</li>
              <li>Ask AI-এর উত্তর দিতে Google Gemini। ওখানে NID, password বা গোপন তথ্য লিখো না।</li>
              <li>OTP আর reminder পাঠাতে SMS provider; employer payment-এ SSLCommerz / bKash।</li>
            </ul>
          ),
        },
        {
          title: 'Cookie',
          body: <p>Login ধরে রাখতে একটা cookie লাগে। Logout করলে সেটা মুছে যায়।</p>,
        },
        {
          title: 'তথ্য বদলানো বা মুছে ফেলা',
          body: (
            <p>
              Profile থেকে তথ্য বদলাতে পারো। <Link href="/settings">Settings</Link>-এর “Delete account” দিয়ে account মুছে ফেলা যায়; company-র কাছে থাকা পুরোনো application-এ নামের জায়গায় “Deleted user” দেখাবে। প্রশ্ন থাকলে লেখো: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>।
            </p>
          ),
        },
      ]}
    />
  );
}
