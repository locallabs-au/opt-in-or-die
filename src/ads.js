const campaigns = [
  {
    type: 'poster', brand: ['MALLOW™', 'Luma+', 'goodfriend.exe'],
    headlines: ['A FACE FOR THE WAY HOME', 'FEEL BETTER BY MORNING', 'A LITTLE MORE LIKE YOU'],
    copy: ['A familiar face for the trip home.', 'A softer landing after a long shift.', 'One small improvement, delivered daily.'],
    sub: ['MALLOW COOKIES', 'LUMA+ WELLNESS', 'GOODFRIEND MEMBERSHIP']
  },
  {
    type: 'subscription', brand: ['PREMIUM+™', 'HomeHub™', 'VANTA'],
    headlines: ['THIS ROUTE REQUIRES PLUS', 'YOUR PLAN HAS CHANGED', 'CONTINUE WITHOUT WAITING'],
    copy: ['Start a trial to use this corridor. Renewal is automatic.', 'Your current plan no longer includes this route.', 'Upgrade now. Cancel by post within five working days.'],
    sub: ['7 DAYS FREE*', 'PLAN NOTICE', 'LIMITED OFFER']
  },
  {
    type: 'captcha', brand: ['HUMAN™ VERIFY', 'NORTHSTAR ID', 'SAFEWAY CHECK'],
    headlines: ['ONE QUICK CHECK', 'CONFIRM THIS SESSION', 'ROUTINE SECURITY CHECK'],
    copy: ['Select the tiles containing a firewall.', 'Confirm that you are still using this account.', 'This check helps keep the network available.'],
    sub: ['SELECT THE FIREWALLS', 'SESSION REVIEW', 'SECURITY CHECK']
  },
  {
    type: 'lead', brand: ['VITALITY MAXX', 'LifePlus™', 'CORECARE'],
    headlines: ['A SHORT CONSULTATION?', 'A BETTER ROUTINE STARTS HERE', 'CHECK YOUR COVERAGE'],
    copy: ['Leave an email address and a partner will get in touch.', 'Tell us where to send your complimentary plan.', 'Request a call about your available benefits.'],
    sub: ['RESULTS MAY VARY', 'PARTNER OFFER', 'NO OBLIGATION*']
  },
  {
    type: 'swarm', brand: ['OPTIMIZER.EXE', 'CLEANUP WIZARD', 'UPDATE SERVICE'],
    headlines: ['UPDATE REQUIRED', 'SYSTEM CHECK IN PROGRESS', 'A BETTER BROWSER IS READY'],
    copy: ['A routine update is waiting for approval.', 'This scan may take longer than expected.', 'Close the windows to finish the update.'],
    sub: ['DO NOT TURN OFF YOUR DEVICE', 'SCAN RUNNING', 'RESTART RECOMMENDED']
  }
];

const pick = list => list[Math.floor(Math.random() * list.length)];

export function generateAdEvent(previousType = '') {
  let choices = campaigns.filter(campaign => campaign.type !== previousType);
  if (!choices.length) choices = campaigns;
  const campaign = pick(choices);
  const variant = Math.floor(Math.random() * 4);
  return {
    type: campaign.type,
    brand: pick(campaign.brand),
    headline: pick(campaign.headlines),
    copy: pick(campaign.copy),
    sub: pick(campaign.sub),
    variant,
    popupSeen: false
  };
}
