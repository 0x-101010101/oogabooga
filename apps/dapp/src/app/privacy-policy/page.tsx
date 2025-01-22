import PatternLayout from '@/components/layouts/pattern-layout'
import Link from 'next/link'

const Page = () => {
  return (
    <PatternLayout>
      <div className=" text-gray-200 p-5 md:p-10">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl font-bold mb-6">PRIVACY POLICY</h1>
          <p className="mb-4">Kuno Development Ltd. Privacy Policy</p>
          <p className="mb-4">Last update: July 15, 2024</p>
          <p className="mb-4">
            At Kuno Development Ltd. (hereafter &quot;Kuno Development&quot;,
            &quot;we&quot;, &quot;us&quot;, &quot;our&quot;), protecting the
            privacy of our users is a top priority. This Privacy Policy explains
            how we collect, use, and share information when you use our product,
            OogaBooga, accessible via our website and application{' '}
            <Link
              href="https://oogabooga.io"
              className="text-blue-400 hover:text-blue-600"
            >
              OogaBooga.io
            </Link>{' '}
            (collectively referred to as the &quot;Interface&quot;).
          </p>
          <p className="mb-4">
            This privacy policy is intended to inform you about the processing
            of your personal data when you access and/or use our Interface (the
            &quot;Privacy Policy&quot;, the &quot;Policy&quot;). Therefore, it
            applies to all your interactions with us via our Interface. We
            advise you to read this Policy carefully to understand how we
            collect and process data and for which purpose.
          </p>
          <p className="mb-4">
            This Privacy Policy does not apply to any processing of data
            collected via channels other than the Interface (including any other
            services or applications provided by third parties). For those, we
            advise you to consult the corresponding and applicable privacy
            policies.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            1. Identity of the Data Controller
          </h2>
          <p className="mb-4">
            We, Kuno Development Ltd., act as the data controller of your
            personal data. This means we decide &quot;why&quot; and
            &quot;how&quot; your personal data is processed in connection with
            the Interface and in line with this Policy.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            2. Categories of Data We Process
          </h2>
          <p className="mb-4">
            When you use the Interface, the categories of data we collect are
            limited to the following:
          </p>
          <ul className="list-disc pl-5 mb-4">
            <li>
              <p>Data automatically collected when you use the Interface:</p>
              <ul className="list-disc pl-5">
                <li>
                  <strong>IP Addresses and Browser Information:</strong> This
                  includes your IP address, browser type, Internet Service
                  Provider (ISP), date and time stamp, referring/exit pages, and
                  possibly the number of clicks. This data is collected
                  automatically to enhance your experience and maintain
                  security;
                </li>
                <li>
                  <strong>Cookies and Tracking Technologies:</strong> We may use
                  cookies and similar technologies to store information on your
                  device. For more details, refer to Section 6 (Cookies and
                  Tracking Technologies) of this Policy; and
                </li>
                <li>
                  <strong>
                    Behavioral data related to your use of the Interface:
                  </strong>{' '}
                  Content viewed, features accessed, and your status on our
                  Interface, such as launches, taps, clicks, scrolling data,
                  etc.
                </li>
              </ul>
            </li>
          </ul>
          <p className="mb-4">
            We do not collect private keys, wallet seeds, or any other sensitive
            personal data. Never trust anyone or any application that asks you
            to enter your private keys or wallet seed.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            3. How and Why We Use Your Personal Data
          </h2>
          <p className="mb-4">
            We process your personal data for the following purposes and on the
            following legal bases:
          </p>

          <div className="overflow-x-auto max-w-[95%]">
            <table className="shadow-lg w-full text-sm text-left text-gray-300 bg-gray-800">
              <thead className="text-xs text-gray-400 uppercase bg-gray-700">
                <tr>
                  <th className="px-4 py-2 text-left border-b border-gray-600">
                    Purpose
                  </th>
                  <th className="px-4 py-2 text-center border-b border-gray-600">
                    Legal Basis
                  </th>
                  <th className="px-4 py-2 text-right border-b border-gray-600">
                    Categories of Data Concerned
                  </th>
                </tr>
              </thead>
              <tbody className="bg-gray-800">
                <tr>
                  <td className="border px-4 py-2 text-left border-gray-700">
                    To provide the Interface, assess, analyze, and improve
                    performance, and perform maintenance work
                  </td>
                  <td className="border px-4 py-2 text-center border-gray-700">
                    Legitimate interest to optimize our tools and ensure user
                    satisfaction
                  </td>
                  <td className="border px-4 py-2 text-right border-gray-700">
                    Personal data automatically collected as described under
                    Section 2
                  </td>
                </tr>
                <tr>
                  <td className="border px-4 py-2 text-left border-gray-700">
                    To communicate with you and answer your queries, and provide
                    support
                  </td>
                  <td className="border px-4 py-2 text-center border-gray-700">
                    Legitimate interest to ensure proper communication
                  </td>
                  <td className="border px-4 py-2 text-right border-gray-700">
                    Personal data you provide as described under Section 2
                  </td>
                </tr>
                <tr className="bg-gray-800">
                  <td className="border px-4 py-2 text-left border-gray-700">
                    To maintain a secure environment, prevent fraud, and ensure
                    security
                  </td>
                  <td className="border px-4 py-2 text-center border-gray-700">
                    Legitimate interest to ensure compliance with applicable
                    laws and security
                  </td>
                  <td className="border px-4 py-2 text-right border-gray-700">
                    Personal data automatically collected as described under
                    Section 2
                  </td>
                </tr>
                <tr className="bg-gray-800">
                  <td className="border px-4 py-2 text-left border-gray-700">
                    To comply with legal and regulatory obligations
                  </td>
                  <td className="border px-4 py-2 text-left border-gray-700">
                    Necessary for compliance with legal obligations
                  </td>
                  <td className="border px-4 py-2 text-left border-gray-700">
                    Personal data you provide and data automatically collected
                    as described under Section 2
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <br />
          <p className="mb-4">
            We do not process your personal data for any purpose that is
            incompatible with the purposes listed above;
          </p>
          <p className="mb-4">
            We use your data to deliver and enhance the performance of our
            Interface. This is based on our legitimate interest to optimize our
            services and ensure user satisfaction; and
          </p>
          <p className="mb-4">
            We use your data to maintain a secure environment, prevent fraud,
            and ensure compliance with legal obligations.
          </p>

          <h2 className="text-4xl font-semibold mt-8 mb-4">
            3. Sharing Your Personal Data
          </h2>
          <p className="mb-4">
            We may share your personal data with third parties under the
            following circumstances:
          </p>
          <ul className="list-disc pl-5 mb-4">
            <li>
              <strong>Service Providers:</strong> To help us operate, provide,
              and enhance our services (e.g., analytics, security); and
            </li>
            <li>
              <strong>Legal Compliance:</strong> When required by law or
              necessary to protect our rights.
            </li>
          </ul>
          <p className="mb-4">
            We ensure that any third parties with whom we share data adhere to
            strict data protection standards.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            4. Transfer of Personal Data
          </h2>
          <p className="mb-4">
            We do not transfer your personal data outside the jurisdictions
            where we operate except as otherwise provided for in this Policy.
            All data processing is conducted within our secure systems.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            5. Data Retention Period
          </h2>
          <p className="mb-4">
            We retain your personal data only for as long as necessary for the
            purposes specified in this Policy and in accordance with applicable
            laws. This means the retention periods may vary depending on the
            purpose of the processing.
          </p>
          <p className="mb-4">
            When determining the appropriate retention period, we consider the
            category and amount of personal data, potential risks and harm,
            specific processing purposes, availability of alternative means, and
            applicable legal requirements.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            6. Cookies and Other Tracking Technologies
          </h2>
          <p className="mb-4">
            Cookies and similar tracking technologies are text files that can be
            stored on your devices when you visit an online service. We use
            cookies to store information on your device for later access. Except
            for necessary cookies, you are free to refuse the deposit of cookies
            at any time. For more information, please refer to the settings in
            your browser.
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">7. Your Rights</h2>
          <p className="mb-4">
            In accordance with applicable personal data protection regulations,
            including the GDPR, you have the following rights: access,
            rectification, deletion, objection, restriction of processing, and
            data portability of your personal data.
          </p>
          <p className="mb-4">
            Please note that some of these rights are subject to specific
            conditions. If your situation does not meet these conditions, we may
            not be able to respond to your request. We will inform you of the
            reasons for any refusal.
          </p>
          <ul className="list-disc pl-5 mb-4">
            <li>
              Right of access – You may request access to your personal data at
              any time.
            </li>
            <li>
              Right of rectification – You have the right to ask us to rectify
              any inaccurate or incomplete personal data.
            </li>
            <li>
              Right to erasure / to be forgotten – You can ask us to delete your
              personal data if it is no longer necessary for the processing.
            </li>
            <li>
              Right to restriction of processing – You may request that we
              restrict the processing of your personal data on grounds relating
              to your particular situation.
            </li>
            <li>
              Right to data portability – You may request portability of the
              personal data you have provided us with.
            </li>
            <li>
              Right to object – You may object at any time to our processing of
              your personal data.
            </li>
            <li>
              Right to withdraw consent – You have the right to withdraw consent
              at any time for processing based on consent.
            </li>
          </ul>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            8. Residents of the EEA (European Economic Area)
          </h2>
          <p className="mb-4">
            If you are a resident of the European Economic Area
            (&quot;EEA&quot;), you have certain rights and protections under the
            law regarding the processing of your personal data.
          </p>
          <h2 className="pl-3 text-2xl font-semibold mt-8 mb-4">
            8.1. Legal Basis for Processing
          </h2>
          <p className="pl-3 mb-4">
            If you are a resident of the EEA, when we process your personal data
            we will only do so in the following situations: We need to use your
            personal data to perform our responsibilities under our contract
            with you. We have a legitimate interest in processing your personal
            data. For example, we may process your personal data to send you
            marketing communications, to communicate with you about changes to
            our Services, and to provide, secure, and improve our Services. You
            have consented to the processing of your personal data for one or
            more specific purposes.
          </p>
          <h2 className="pl-3 text-2xl font-semibold mt-8 mb-4">
            8.2. Data Subject Requests
          </h2>
          <p className="pl-3 mb-4">
            If you are a resident of the EEA, you have the right to access
            personal data we hold about you and to ask that your personal data
            be corrected, erased, or transferred. You may also have the right to
            object to, or request that we restrict, certain processing. If you
            would like to exercise any of these rights, you can contact us as
            indicated below.
          </p>
          <h2 className="pl-3 text-2xl font-semibold mt-8 mb-4">
            8.3. Questions or Complaints
          </h2>
          <p className="pl-3 mb-4">
            If you are a resident of the EEA and have a concern about our
            processing of personal data that we are not able to resolve, you
            have the right to lodge a complaint with the data privacy authority
            where you reside.
          </p>
          <p className="mb-4 pl-3 ">
            For contact details of your local Data Protection Authority, please
            see:{' '}
            <Link
              href="https://www.edpb.europa.eu/about-edpb/about-edpb/members_en"
              className="text-blue-400 hover:text-blue-600"
            >
              https://www.edpb.europa.eu/about-edpb/about-edpb/members_en
            </Link>
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">9. Contact Us</h2>
          <p className="mb-4">
            If you have any questions regarding the processing of your personal
            data under this Policy, including exercising your rights, contact us
            by email at{' '}
            <Link
              href="mailto:info@oogabooga.io"
              className="text-blue-400 hover:text-blue-600"
            >
              info@oogabooga.io
            </Link>
            .
          </p>
          <h2 className="text-4xl font-semibold mt-8 mb-4">
            10. Changes to this Privacy Policy
          </h2>
          <p className="mb-4">
            We periodically review this Policy to ensure compliance with
            applicable data protection regulations. Updates will be posted on
            this page.
          </p>
          <p className="mb-4">
            We encourage you to review this Policy regularly. Any modifications
            will take effect when posted or on the specified effective date.
            Your continued access and use of the Interface indicate your
            acknowledgment and acceptance of the updated Privacy Policy.
          </p>
        </div>
      </div>
    </PatternLayout>
  )
}

export default Page
