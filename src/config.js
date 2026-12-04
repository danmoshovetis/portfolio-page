// Everything personal lives here. Edit this file, not the scene code.
export const CONFIG = {
  name: 'Daniel Moshovetis',
  initials: 'DM',
  title: 'Robotic Application Engineer',
  company: 'Symbotic',
  location: 'Lawrence, Massachusetts',

  github: {
    url: 'https://github.com/danmoshovetis',
    handle: 'danmoshovetis',
  },

  // Fill these in: url like 'https://www.linkedin.com/in/your-handle', handle like 'your-handle'
  linkedin: {
    url: 'https://www.linkedin.com/in/dan-mosh/',
    handle: 'dan-mosh',
  },

  resume: {
    // Path or URL to the real PDF, e.g. 'assets/resume.pdf'
    pdf: '',
    // Optional PNG/JPG of page 1, shown on the paper you pick up. If empty, a preview is drawn from the data below.
    previewImage: '',
  },

  degree: {
    school: 'University of Central Florida',
    // e.g. 'Bachelor of Science in Computer Engineering'
    title: '',
    year: '',
    // PNG/JPG of your digital diploma, e.g. 'assets/degree.png'. Replaces the drawn placeholder inside the frame.
    image: '',
    // Verified digital credential on Parchment
    link: 'https://www.parchment.com/lp/award/7245437a-d50e-49ae-96a0-aec2b79ece2c',
  },

  // NASA KSC internship completion certificate, shown in the frame on the bookshelf.
  nasaCert: {
    image: 'assets/nasa-cert.jpg',
    title: 'NASA internship',
    org: 'Office of STEM Engagement, Kennedy Space Center',
  },

  experience: [
    {
      role: 'Robotic Application Engineer I',
      org: 'Symbotic',
      where: 'Wilmington, MA',
      dates: 'Sep 2025 – Present',
      bullets: [
        'Build the Next.js teleoperations web app operators use to remotely recover bots at customer sites, replacing the legacy Python tool.',
        'Build Tableau dashboards on Snowflake/SQL tracking teleop performance and structure health for leadership and customers.',
      ],
    },
    {
      role: 'Software Engineer Intern',
      org: 'Limbitless Solutions',
      where: 'Orlando, FL',
      dates: 'Aug 2024 – Mar 2025',
      bullets: ['Built full-stack internal tools in Flutter/Dart.'],
    },
    {
      role: 'Systems Software Teaching Assistant',
      org: 'University of Central Florida',
      where: 'Orlando, FL',
      dates: 'Jan 2023 – Aug 2024',
      bullets: ['Supported students in the Systems Software course.'],
    },
    {
      role: 'Digital Transformation Intern',
      org: 'NASA Kennedy Space Center',
      where: 'Merritt Island, FL',
      dates: 'Jan 2023 – May 2023',
      bullets: ['Model-based systems engineering work in MagicDraw.'],
    },
  ],
};
