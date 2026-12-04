// Everything personal lives here. Edit this file, not the scene code.
export const CONFIG = {
  name: 'Daniel Moshovetis',
  initials: 'DM',
  title: 'Robotics Application Engineer',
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
    // Public copy (no phone number). The full version is kept outside the repo.
    pdf: 'assets/Daniel_Moshovetis_Resume.pdf',
    // Page 1 at 2048 px tall (about screen size), warm paper tone, solid ink; shown on the paper you pick up.
    previewImage: 'assets/resume-page1.jpg',
  },

  degree: {
    school: 'University of Central Florida',
    title: 'Bachelor of Science in Computer Science',
    year: '2025',
    // Scan of the diploma (conferred August 1, 2025). Replaces the drawn placeholder inside the frame.
    image: 'assets/degree.png',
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
      role: 'Robotics Application Engineer I',
      org: 'Symbotic',
      where: 'Wilmington, MA',
      dates: 'Sep 2025 – Present',
      bullets: [
        'Support the Next.js teleoperations web app dozens of operators use to remotely recover thousands of robots a day at sites across the US and Mexico.',
        'Tested and closed the gaps in the move off the legacy Python tool; own the teleop control UI for a new robot variant.',
        'Built daily-refreshed Tableau dashboards on Snowflake/SQL for the teleop team, leadership and customers.',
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
