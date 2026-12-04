"""Build Daniel_Moshovetis_Resume.pdf in the same style as the previous résumé (Times, ruled section headings)."""
from reportlab.lib.pagesizes import letter
from reportlab.lib.units import inch
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_RIGHT
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, ListFlowable, ListItem, Flowable
from reportlab.lib import colors

import sys
WEB = "--web" in sys.argv  # public copy for the website: no phone number
OUT = "assets/Daniel_Moshovetis_Resume.pdf" if WEB else "Daniel_Moshovetis_Resume.pdf"  # run from the repo root

BODY = 10
S = {
    "name": ParagraphStyle("name", fontName="Times-Roman", fontSize=21, leading=25),
    "sub": ParagraphStyle("sub", fontName="Times-Roman", fontSize=BODY, leading=12.5),
    "h": ParagraphStyle("h", fontName="Times-Roman", fontSize=15, leading=18),
    "b": ParagraphStyle("b", fontName="Times-Bold", fontSize=BODY, leading=12.5),
    "t": ParagraphStyle("t", fontName="Times-Roman", fontSize=BODY, leading=12.5),
    "tr": ParagraphStyle("tr", fontName="Times-Roman", fontSize=BODY, leading=12.5, alignment=TA_RIGHT),
    "li": ParagraphStyle("li", fontName="Times-Roman", fontSize=BODY, leading=12.3),
}


class Rule(Flowable):
    def __init__(self, width, thickness=1.1):
        super().__init__()
        self.width, self.thickness = width, thickness

    def wrap(self, *a):
        return self.width, self.thickness + 2

    def draw(self):
        self.canv.setLineWidth(self.thickness)
        self.canv.line(0, 1, self.width, 1)


def section(title, width):
    return [Spacer(1, 5), Paragraph(title, S["h"]), Spacer(1, 1), Rule(width), Spacer(1, 5)]


def two_col(left, right, width, lstyle="b", rstyle="tr"):
    t = Table([[Paragraph(left, S[lstyle]), Paragraph(right, S[rstyle])]], colWidths=[width * 0.7, width * 0.3])
    t.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                           ("TOPPADDING", (0, 0), (-1, -1), 0), ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
                           ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    return t


def bullets(items):
    return ListFlowable([ListItem(Paragraph(i, S["li"]), leftIndent=18, value="•") for i in items],
                        bulletType="bullet", start="•", leftIndent=18, bulletFontName="Times-Roman", bulletFontSize=BODY,
                        spaceBefore=3, spaceAfter=0)


def role(title, dates, org, place, items, width):
    return [two_col(title, dates, width), two_col(org, place, width, "t", "tr"), bullets(items), Spacer(1, 7)]


def project(name, tech, role_line, items, width):
    return [Paragraph(f"<b>{name}</b> | {tech}", S["t"]), Paragraph(role_line, S["t"]), bullets(items), Spacer(1, 7)]


def build():
    doc = SimpleDocTemplate(OUT, pagesize=letter, leftMargin=0.6 * inch, rightMargin=0.6 * inch,
                            topMargin=0.4 * inch, bottomMargin=0.4 * inch,
                            title="Daniel Moshovetis - Resume", author="Daniel Moshovetis")
    W = doc.width
    st = []
    st += [Paragraph("Daniel Moshovetis", S["name"]), Spacer(1, 4),
           Paragraph("Robotics Application Engineer", S["sub"]),
           Paragraph("Lawrence, MA | danmoshovetis@gmail.com | " + ("" if WEB else "802.495.6978 | ") +
                     "linkedin.com/in/dan-mosh | github.com/danmoshovetis", S["sub"])]

    st += section("Education", W)
    st += [two_col("University of Central Florida", "Aug 2021 – Aug 2025", W),
           Paragraph("Bachelor of Science – Computer Science | Graduated August 2025", S["t"]), Spacer(1, 6),
           Paragraph("<b>Relevant Certifications</b>", S["t"]),
           bullets(["Responsive Web Design (2023)", "AWS Certified Developer - Associate (IP)"])]

    st += section("Experience", W)
    st += role("Robotics Application Engineer", "Sep 2025 – Present", "Symbotic", "Wilmington, MA", [
        "Support the Next.js teleoperations web app that 50+ operators use around the clock to remotely recover about "
        "2,800 robots a day across 30+ US and Mexico sites, each one avoiding a level shutdown for a manual extraction.",
        "Fixed remaining gaps and tested the app end to end for the cutover from the legacy containerized Python tool; "
        "own the teleoperation control UI for a new dual-payload robot.",
        "Built 12 daily-refreshed Tableau dashboards on Snowflake (SQL) across 30+ sites for the teleoperations team, "
        "leadership and our largest customer; one replaced an hourly manual suspect-case tally (about 4–8 operator-hours a day).",
    ], W)
    st += role("Software Engineer Intern", "Aug 2024 – Mar 2025", "Limbitless Solutions Inc", "Orlando, FL", [
        "Built and deployed a full-stack room reservation system used by 60+ employees to schedule meetings across three "
        "lab rooms, replacing a manual booking process and improving scheduling efficiency.",
        "Created a research study management platform that generates study slots and automates participant registration, "
        "replacing manual entry by 2-3 employees and syncing with the employee calendar.",
    ], W)
    st += role("Systems Engineering Intern", "Jan 2023 – Jun 2023", "NASA – Kennedy Space Center", "Merritt Island, FL", [
        "Coordinated with commercial lunar payload designers to understand their physical and software testing process.",
        "Designed a model-based format for software testing documentation that is easier to convert and collaborate on.",
        "Created a process to convert the model-based format into traditional documents for relevant stakeholders.",
    ], W)

    st += section("Projects", W)
    st += project("3D Portfolio Site", "Three.js; JavaScript; GitHub Actions; Vercel",
                  "Personal – portfolio-page-two-jade.vercel.app", [
        "Built a first-person Three.js desk scene where visitors lean into monitors, pick up the résumé, and inspect credentials.",
        "Rendered a live GitHub profile onto an in-scene monitor from the GitHub REST and GraphQL APIs, refreshed nightly "
        "by GitHub Actions and deployed continuously on Vercel.",
    ], W)
    st += project("Nothing But Docs…", "Svelte; Tailwind; JavaScript", "Front End Engineer", [
        "Built a responsive web application for sharing and reviewing software documentation.",
        "Implemented key features such as a ratings system, user comments, and tagging functionality to improve "
        "content engagement.",
    ], W)

    st += section("Relevant Skills", W)
    st += [Paragraph("<b>Languages:</b> Java | JavaScript | TypeScript | Python | SQL | C | C++ | Haskell | Dart | HTML | CSS", S["t"]),
           Spacer(1, 2),
           Paragraph("<b>Frameworks &amp; Tools:</b> Next.js | React | Flutter | Three.js | Snowflake | Tableau | MySQL | Firebase | "
                     "Google API | Git | GitHub Actions | Vercel | Android Studio", S["t"]),
           Spacer(1, 2),
           Paragraph("<b>Strengths:</b> Analytical Problem Solving | Effective Communicator | Confident Collaborator | Leadership", S["t"])]
    doc.build(st)


if __name__ == "__main__":
    build()
    from pypdf import PdfReader
    print("pages:", len(PdfReader(OUT).pages))
