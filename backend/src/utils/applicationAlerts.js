import { Notification } from '../models/Notification.js';
import { publicId } from './hash.js';
import { sendMail } from './mailer.js';

const STATUS_COPY = {
  Shortlisted: {
    type: 'job',
    title: 'You were shortlisted',
    headline: (jobTitle, company) =>
      `Great news — you have been shortlisted for ${jobTitle} at ${company}.`,
    detail: 'The recruiter moved your application to Shortlisted. Check My applications for the latest pipeline status.',
  },
  Interviewing: {
    type: 'job',
    title: 'Interview stage unlocked',
    headline: (jobTitle, company) =>
      `You are now in the interview stage for ${jobTitle} at ${company}.`,
    detail: 'Prepare using your verified SkillVault portfolio. Open My applications to track the next step.',
  },
  Hired: {
    type: 'job',
    title: 'You were hired',
    headline: (jobTitle, company) =>
      `Congratulations — ${company} marked you as Hired for ${jobTitle}.`,
    detail: 'Your application pipeline is complete. Keep this verified record in your SkillVault portfolio.',
  },
  Rejected: {
    type: 'job',
    title: 'Application not selected',
    headline: (jobTitle, company) =>
      `${company} closed your application for ${jobTitle}.`,
    detail: 'This round did not move forward. Keep adding verified achievements to strengthen future matches.',
  },
  Applied: {
    type: 'job',
    title: 'Application received',
    headline: (jobTitle, company) =>
      `Your application for ${jobTitle} at ${company} is now marked Applied.`,
    detail: 'You will get another alert if the recruiter changes this status.',
  },
};

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function notifyApplicationStatusChange({
  application,
  job,
  previousStatus,
  newStatus,
}) {
  const jobTitle = job?.title || 'this role';
  const company = job?.company || 'the recruiter';
  const copy = STATUS_COPY[newStatus] || STATUS_COPY.Applied;
  const headline = copy.headline(jobTitle, company);
  const message = `${headline} Previous status: ${previousStatus}.`;
  const createdAt = new Date().toISOString();

  await Notification.create({
    id: publicId('notif'),
    studentEmail: application.studentEmail,
    type: copy.type,
    title: copy.title,
    message,
    activityId: null,
    jobId: application.jobId || null,
    applicationId: application.id || null,
    createdAt,
    read: false,
  });

  const firstName = (application.studentName || 'there').split(' ')[0];
  const emailStatus = await sendMail({
    to: application.studentEmail,
    subject: `SkillVault · ${copy.title} · ${jobTitle}`,
    text: `Hi ${firstName},\n\n${headline}\n\n${copy.detail}\n\nPrevious status: ${previousStatus}\nCurrent status: ${newStatus}\n\nOpen SkillVault → Student dashboard → My applications.\n`,
    html: `
      <div style="font-family:Georgia,serif;background:#172120;color:#F3F1EA;padding:28px">
        <p style="color:#B7F34A;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;margin:0 0 12px">SkillVault · Govt J&amp;K</p>
        <h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(copy.title)}</h1>
        <p style="line-height:1.55">${escapeHtml(headline)}</p>
        <p style="line-height:1.55;color:#9FB0AD">${escapeHtml(copy.detail)}</p>
        <p style="font-size:13px;color:#9FB0AD">Previous status: <strong style="color:#F3F1EA">${escapeHtml(previousStatus)}</strong> → Current: <strong style="color:#B7F34A">${escapeHtml(newStatus)}</strong></p>
        <p style="margin-top:24px;font-size:12px;color:#9FB0AD">This alert was also stored in your SkillVault notification bell.</p>
      </div>
    `,
  });

  return { inApp: true, email: emailStatus };
}
