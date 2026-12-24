import type { Metadata } from 'next';
import Link from 'next/link';
import { TextPage } from '@/components/site/TextPage';
import { SUPPORT_EMAIL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'jobpi.com.bd ব্যবহারের নিয়ম — job seeker, employer আর feed-এর জন্য।',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <TextPage
      label="Terms"
      title="Terms of Use"
      subtitle="jobpi ব্যবহার করলে এই নিয়মগুলো মানতে হবে।"
      updated="২৪ ডিসেম্বর ২০২৬"
      sections={[
        {
          title: 'সবার জন্য',
          body: (
            <ul>
              <li>নিজের সঠিক তথ্য দাও। অন্যের নাম, BTEB roll বা certificate ব্যবহার করা যাবে না।</li>
              <li>Password কাউকে দিও না।</li>
              <li>Spam, গালাগালি, ভুয়া তথ্য বা টাকা চাওয়া post সরিয়ে দেওয়া হবে, account বন্ধ হতে পারে।</li>
            </ul>
          ),
        },
        {
          title: 'Job seeker',
          body: (
            <ul>
              <li>Apply করা free। চাকরির জন্য jobpi কোনো টাকা নেয় না।</li>
              <li>
                আমরা চাকরির guarantee দিই না; নিয়োগের সিদ্ধান্ত company-র। <Link href="/safety">নিরাপদ থাকার নিয়ম</Link> পড়ে নাও।
              </li>
            </ul>
          ),
        },
        {
          title: 'Employer',
          body: (
            <ul>
              <li>শুধু আসল, খোলা পদের job দেওয়া যাবে; diploma engineer-দের যোগ্যতা থাকতে হবে।</li>
              <li>প্রার্থীর কাছে কোনো নামে টাকা চাওয়া যাবে না।</li>
              <li>প্রার্থীর তথ্য শুধু নিয়োগের কাজে ব্যবহার করা যাবে।</li>
              <li>নিয়ম ভাঙলে job বা company সরিয়ে দেওয়া হবে।</li>
            </ul>
          ),
        },
        {
          title: 'Govt circular',
          body: <p>Circular-এর তথ্য আমরা official notice দেখে দিই, তবু ভুল থাকতে পারে। Apply করার আগে official notice মিলিয়ে নাও; দুটোর মধ্যে পার্থক্য থাকলে official notice-ই ঠিক।</p>,
        },
        {
          title: 'Ask AI',
          body: <p>AI-এর উত্তরে ভুল থাকতে পারে। গুরুত্বপূর্ণ তথ্য (deadline, বয়স, fee) official জায়গায় যাচাই করো।</p>,
        },
        {
          title: 'যোগাযোগ',
          body: (
            <p>
              নিয়ম বদলালে এই পাতায় জানানো হবে। প্রশ্ন: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>।
            </p>
          ),
        },
      ]}
    />
  );
}
