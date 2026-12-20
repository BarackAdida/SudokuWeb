export default function Policy() {
  return (
    <>
      <main>
        <div className="policy-container">
          <h1>Privacy Policy</h1>
          <p className="meta">
            <strong>Sudoku Stack</strong> — Android app and backend services
            <br />
            Last updated: 10 October 2026 · Effective immediately
          </p>

          <p>
            This Privacy Policy explains what personal data we collect, why we
            collect it, who we share it with, how long we keep it, and the
            rights you have over it. It applies to the Sudoku Stack Android
            application (“the App”) and the backend services that power it, and
            is issued by the developer identified in section&nbsp;1.
          </p>

          <div className="callout">
            <strong>Summary.</strong> We collect the minimum data needed to run
            a sudoku game with accounts, saved progress, rankings, and in-app
            purchases. We do not sell your data. We do not show ads. We do not
            use your data to target you. You can delete your account and all
            associated data at any time, both from inside the App and via a web
            page.
          </div>

          <h2>1. Who we are (data controller)</h2>
          <p>The data controller responsible for your personal data is:</p>
          <p>
            <strong>Adida Barack Pilly</strong>
            <br />
            P.O. Box 40302
            <br />
            Kenya
            <br />
            Email:{' '}
            <a href="mailto:sudokustack@gmail.com">sudokustack@gmail.com</a>
          </p>
          <p>
            In this policy, “we”, “us”, and “our” refer to Adida Barack Pilly,
            and “you” refers to the user of the App.
          </p>

          <h2>2. What data we collect</h2>

          <h3>2.1 Information you give us</h3>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Username, email address, hashed password</td>
                <td>To create your account and let you sign in.</td>
              </tr>
              <tr>
                <td>Country (optional)</td>
                <td>
                  To show you and others in the correct country leaderboards.
                </td>
              </tr>
              <tr>
                <td>Profile picture (optional)</td>
                <td>
                  To display next to your name in rankings and friend lists.
                </td>
              </tr>
              <tr>
                <td>Messages you send to other players</td>
                <td>
                  To deliver your messages and show your conversation history.
                </td>
              </tr>
            </tbody>
          </table>

          <h3>2.2 Information generated when you use the App</h3>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Puzzle sessions and completed games</td>
                <td>
                  To let you resume games and to compute your statistics.
                </td>
              </tr>
              <tr>
                <td>Scores, difficulty, time, mistakes, hints used</td>
                <td>To power your stats, rankings, and score breakdowns.</td>
              </tr>
              <tr>
                <td>Sudocoin balance and in-app purchase records</td>
                <td>
                  To track your wallet, grant the items you buy, and prevent
                  fraud.
                </td>
              </tr>
              <tr>
                <td>Friendships, friend requests, and social activity</td>
                <td>To make the social features of the App work.</td>
              </tr>
            </tbody>
          </table>

          <h3>2.3 Information collected automatically</h3>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  IP address and request metadata (timestamp, endpoint, user
                  agent)
                </td>
                <td>
                  Recorded briefly by our hosting provider for security, abuse
                  prevention, and debugging. Not used for profiling.
                </td>
              </tr>
              <tr>
                <td>Server error logs</td>
                <td>To diagnose crashes and bugs.</td>
              </tr>
            </tbody>
          </table>

          <h3>
            2.4 What we do <em>not</em> collect
          </h3>
          <p>
            We do not collect your precise location, contacts, calendar, SMS,
            call logs, biometric data, or advertising identifier. We do not
            access your photo library except when you explicitly pick a picture
            to use as your profile avatar.
          </p>

          <h2>3. Why we process your data (purposes)</h2>
          <ul>
            <li>
              Creating and managing your account, verifying your email address,
              and resetting your password.
            </li>
            <li>
              Saving your game progress so you can resume on any device.
            </li>
            <li>
              Computing and displaying your personal statistics, rankings, and
              score breakdowns.
            </li>
            <li>Delivering the social features (friends, messages, gifted items).</li>
            <li>
              Processing in-app purchases and granting the entitlements you paid
              for.
            </li>
            <li>
              Sending you transactional emails such as verification codes,
              password resets, and purchase confirmations.
            </li>
            <li>
              Detecting, investigating, and preventing fraud, abuse, and
              violations of our Terms.
            </li>
            <li>
              Complying with legal obligations, including tax and accounting
              rules.
            </li>
          </ul>

          <h2>4. Legal bases for processing (GDPR)</h2>
          <p>
            If you are in the European Economic Area, the United Kingdom, or
            Switzerland, we rely on the following legal bases:
          </p>
          <ul>
            <li>
              <strong>Performance of a contract</strong> — to provide the App
              and the services you signed up for.
            </li>
            <li>
              <strong>Legitimate interests</strong> — to keep the service
              secure, prevent abuse, and improve the App.
            </li>
            <li>
              <strong>Consent</strong> — for optional features you choose to
              enable (for example, uploading a profile picture).
            </li>
            <li>
              <strong>Legal obligation</strong> — to keep records where the law
              requires us to.
            </li>
          </ul>

          <h2>5. Who we share your data with</h2>
          <p>
            We do not sell your personal data. We share it only with the
            following processors, each of which is bound by a data-processing
            agreement and may only use your data to provide their service to us:
          </p>
          <table>
            <thead>
              <tr>
                <th>Provider</th>
                <th>Purpose</th>
                <th>Data shared</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Render</td>
                <td>Application hosting</td>
                <td>All data, as it passes through the app servers</td>
              </tr>
              <tr>
                <td>Neon</td>
                <td>PostgreSQL database hosting</td>
                <td>All stored account, gameplay, and social data</td>
              </tr>
              <tr>
                <td>Cloudflare (R2)</td>
                <td>Avatar image storage and CDN</td>
                <td>Profile images you upload</td>
              </tr>
              <tr>
                <td>RevenueCat</td>
                <td>In-app purchase management</td>
                <td>Purchase events and an anonymized customer ID</td>
              </tr>
              <tr>
                <td>Google Play</td>
                <td>App distribution and payment processing</td>
                <td>Purchase data (payment card details never reach us)</td>
              </tr>
              <tr>
                <td>Google</td>
                <td>Sign-in with Google (optional)</td>
                <td>
                  Email and display name, only if you choose to sign in with
                  Google
                </td>
              </tr>
              <tr>
                <td>Resend</td>
                <td>Transactional email delivery</td>
                <td>Email address and the message content we send you</td>
              </tr>
            </tbody>
          </table>
          <p>
            We may also disclose data if required by law, court order, or to
            protect the rights, property, or safety of our users or the public.
            If we are ever involved in a merger or acquisition, your data may
            transfer to the successor; we will notify you before that happens.
          </p>

          <h2>6. International transfers</h2>
          <p>
            Our processors are located in the United States, the European Union,
            and other jurisdictions. Where personal data is transferred outside
            your country, we rely on appropriate safeguards such as the
            European Commission’s Standard Contractual Clauses, or an equivalent
            legal mechanism, as required by applicable law.
          </p>

          <h2>7. How long we keep your data</h2>
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Retention</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Account and gameplay data</td>
                <td>While your account is active.</td>
              </tr>
              <tr>
                <td>After you delete your account</td>
                <td>
                  Purged from live systems immediately; purged from encrypted
                  backups within 30 days.
                </td>
              </tr>
              <tr>
                <td>Purchase and tax records</td>
                <td>
                  Up to 7 years, as required by accounting and tax law. Retained
                  in anonymized form and not used for any other purpose.
                </td>
              </tr>
              <tr>
                <td>Server access and error logs</td>
                <td>Up to 30 days.</td>
              </tr>
            </tbody>
          </table>

          <h2>8. How we secure your data</h2>
          <ul>
            <li>
              All network traffic between the App and our servers uses TLS
              (HTTPS).
            </li>
            <li>
              Passwords are stored using a modern one-way hash. We never see
              your plaintext password.
            </li>
            <li>
              Our database and object storage providers encrypt data at rest.
            </li>
            <li>
              Access to production systems is limited to the developer and
              protected by strong authentication.
            </li>
          </ul>
          <p>
            No system is perfectly secure. If you believe your account has been
            compromised, contact us immediately at{' '}
            <a href="mailto:sudokustack@gmail.com">sudokustack@gmail.com</a>.
          </p>

          <h2>9. Your rights</h2>

          <h3>9.1 Rights for everyone</h3>
          <p>Regardless of where you live, you may contact us at any time to:</p>
          <ul>
            <li>Ask what personal data we hold about you.</li>
            <li>Correct data that is inaccurate.</li>
            <li>Delete your account and all associated data.</li>
          </ul>

          <h3>9.2 Additional rights for EEA, UK, and Swiss users (GDPR)</h3>
          <ul>
            <li>
              <strong>Access</strong> — obtain a copy of your personal data.
            </li>
            <li>
              <strong>Rectification</strong> — have inaccurate data corrected.
            </li>
            <li>
              <strong>Erasure</strong> — have your data deleted (“right to be
              forgotten”).
            </li>
            <li>
              <strong>Restriction</strong> — limit how we use your data.
            </li>
            <li>
              <strong>Portability</strong> — receive your data in a
              machine-readable format.
            </li>
            <li>
              <strong>Objection</strong> — object to processing based on
              legitimate interests.
            </li>
            <li>
              <strong>Withdraw consent</strong> — where processing is based on
              consent, withdraw it at any time without affecting the lawfulness
              of prior processing.
            </li>
            <li>
              <strong>Lodge a complaint</strong> — with your local data
              protection authority.
            </li>
          </ul>

          <h3>9.3 Additional rights for California residents (CCPA/CPRA)</h3>
          <ul>
            <li>
              You have the right to know what categories of personal information
              we collect, the sources, and the purposes.
            </li>
            <li>
              You have the right to request deletion of your personal
              information.
            </li>
            <li>
              You have the right to correct inaccurate personal information.
            </li>
            <li>
              You have the right to opt out of the “sale” or “sharing” of
              personal information.{' '}
              <strong>
                We do not sell or share your personal information for
                cross-context behavioral advertising.
              </strong>
            </li>
            <li>
              You have the right not to be discriminated against for exercising
              your rights.
            </li>
          </ul>

          <h3>9.4 Additional rights for Kenya (Data Protection Act 2019)</h3>
          <p>
            As a data subject under the Kenya DPA 2019, you have the right to be
            informed, to access, to object, to rectification, to erasure, to
            data portability, and to lodge a complaint with the Office of the
            Data Protection Commissioner (
            <a
              href="https://www.odpc.go.ke"
              target="_blank"
              rel="noopener noreferrer"
            >
              odpc.go.ke
            </a>
            ).
          </p>

          <h3>9.5 How to exercise your rights</h3>
          <p>
            Email{' '}
            <a href="mailto:sudokustack@gmail.com">sudokustack@gmail.com</a> from
            the address associated with your account, or use the in-app deletion
            flow at <strong>Profile → Settings → Delete account</strong>. We
            respond within 30 days. For a faster, self-service option, use the
            deletion page at <a href="/delete-account/">/delete-account/</a>.
          </p>

          <h2>10. Children’s privacy</h2>
          <p>
            The App is not directed at children under 13 years of age. We do not
            knowingly collect personal data from children under 13. If you are
            under 13, do not create an account or submit any personal
            information. If we become aware that we have collected personal data
            from a child under 13, we will delete it promptly. If you are a
            parent or guardian and believe your child has provided us with
            personal data, contact us at{' '}
            <a href="mailto:sudokustack@gmail.com">sudokustack@gmail.com</a>.
          </p>

          <h2>11. Cookies and similar technologies</h2>
          <p>
            The App does not use browser cookies. Our backend uses standard
            authentication tokens, stored on your device, to keep you signed in.
            Our web pages (this policy, the deletion page) do not set tracking
            cookies and do not include third-party analytics or advertising
            scripts.
          </p>

          <h2>12. Do Not Track</h2>
          <p>
            Our web pages do not respond to “Do Not Track” signals because they
            do not track you in the first place.
          </p>

          <h2>13. Changes to this policy</h2>
          <p>
            We may update this policy from time to time. When we do, we change
            the “Last updated” date at the top and, for material changes, notify
            you in the App or by email. Continued use of the App after a change
            means you accept the updated policy.
          </p>

          <h2>14. Governing law and disputes</h2>
          <p>
            This policy is governed by the laws of Kenya. Any dispute arising
            out of or relating to this policy will be subject to the exclusive
            jurisdiction of the courts of Nairobi, Kenya, unless mandatory
            consumer-protection laws in your country of residence give you the
            right to bring proceedings locally.
          </p>

          <h2>15. Contact us</h2>
          <p>
            For any question, concern, or request relating to this policy or
            your personal data, contact:
          </p>
          <p>
            <strong>Adida Barack Pilly</strong>
            <br />
            P.O. Box 40302, Kenya
            <br />
            Email:{' '}
            <a href="mailto:sudokustack@gmail.com">sudokustack@gmail.com</a>
          </p>
        </div>
      </main>

    </>
  );
}