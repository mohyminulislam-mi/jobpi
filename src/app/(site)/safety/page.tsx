import type { Metadata } from 'next';
import Link from 'next/link';
import { TextPage } from '@/components/site/TextPage';
import { SUPPORT_EMAIL, SUPPORT_PHONE, telHref } from '@/lib/site';

export const metadata: Metadata = {
  title: 'চাকরির প্রতারণা থেকে নিরাপদ থাকো',
  description: 'চাকরির জন্য কাউকে টাকা দেবেন না। ভুয়া চাকরি চেনার উপায়, আর কেউ টাকা চাইলে jobpi-তে কীভাবে report করবে।',
  alternates: { canonical: '/safety' },
};

export default function SafetyPage() {
  return (
    <TextPage
      label="Safety"
      title="নিরাপদ থাকো"
      subtitle="চাকরির জন্য কাউকে টাকা দেবেন না — জামানত, training fee, uniform বা interview, কোনো নামেই না।"
      sections={[
        {
          title: 'এগুলো দেখলে সাবধান',
          body: (
            <ul>
              <li>চাকরির আগে টাকা চায়: জামানত, registration, training, medical বা “file খরচ”।</li>
              <li>বিকাশ / নগদ-এ personal number-এ টাকা পাঠাতে বলে।</li>
              <li>“১০০% চাকরির guarantee” দেয়, বা interview ছাড়াই চাকরি পাকা বলে।</li>
              <li>NID, certificate-এর আসল কপি, OTP বা password চায়।</li>
              <li>Company-র ঠিকানা, website বা official email দিতে চায় না।</li>
            </ul>
          ),
        },
        {
          title: 'Apply করার আগে',
          body: (
            <ul>
              <li>Company-র নাম, ঠিকানা আর website আলাদা করে খুঁজে দেখো।</li>
              <li>সরকারি চাকরিতে শুধু circular-এ লেখা official site-এ apply করো। Application fee circular-এ লেখা নিয়মেই দাও, অন্য কারও হাতে না।</li>
              <li>প্রথমবার interview-এ গেলে পরিবারের কাউকে ঠিকানা জানিয়ে যাও।</li>
            </ul>
          ),
        },
        {
          title: 'কেউ টাকা চাইলে',
          body: (
            <>
              <ul>
                <li>টাকা দিও না। কথাবার্তার screenshot রেখে দাও।</li>
                <li>চাকরি বা company page-এর “Report করো” চাপো — তোমার নাম company দেখবে না।</li>
                <li>
                  অথবা সরাসরি জানাও: <Link href="/contact?type=report">complaint form</Link>, <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
                  {SUPPORT_PHONE && (
                    <>
                      , <a href={telHref(SUPPORT_PHONE)}>{SUPPORT_PHONE}</a>
                    </>
                  )}
                </li>
                <li>টাকা দিয়ে ফেললে দেরি না করে থানায় জানাও। জরুরি দরকারে 999।</li>
              </ul>
            </>
          ),
        },
        {
          title: 'আমরা কী করি',
          body: (
            <ul>
              <li>নতুন company আর job admin দেখে অনুমোদন করলে site-এ আসে।</li>
              <li>টাকা চাওয়া বা guarantee দেওয়া job আলাদা করে admin-এর কাছে যায়।</li>
              <li>কয়েকজন report করলে job নিজে থেকেই লুকিয়ে যায়, তারপর admin দেখে।</li>
              <li>“Verified” মানে admin company-র তথ্য দেখেছে। এটা চাকরির guarantee নয়।</li>
            </ul>
          ),
        },
      ]}
    />
  );
}
