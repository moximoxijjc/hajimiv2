import { createFileRoute } from "@tanstack/react-router";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
  LevelFormat,
} from "docx";
import type { ResumeData } from "@/types/resume";
import { performanceMonitor } from "@/lib/performance";
import { logger } from "@/lib/logger";

export const Route = createFileRoute("/api/export-resume")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const endMeasure = performanceMonitor.measureExport("docx")
        
        try {
          const body = await request.json();
          const { resumeData } = body as { resumeData: ResumeData };

          if (!resumeData) {
            logger.warn("[Export] Missing resume data")
            return new Response(
              JSON.stringify({ success: false, error: "缺少简历数据" }),
              { status: 400, headers: { "Content-Type": "application/json" } }
            );
          }

          logger.info("[Export] Starting export", {
            name: resumeData.basic?.name,
            sections: resumeData.menuSections?.filter(s => s.enabled).length || 0,
          })

          const doc = await createResumeDocument(resumeData);
          const buffer = await Packer.toBuffer(doc);

          const name = resumeData.basic?.name || "简历";
          const title = resumeData.basic?.title || "";
          const date = new Date().toISOString().split("T")[0];
          const fileName = `${name}${title ? `-${title}` : ""}-${date}.docx`;

          const duration = endMeasure()
          
          logger.info("[Export] Export completed", {
            fileName,
            duration: `${duration.toFixed(2)}ms`,
            bufferSize: buffer.length,
          })

          return new Response(buffer, {
            status: 200,
            headers: {
              "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
              "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
            },
          });
        } catch (error) {
          const duration = endMeasure()
          logger.error("Export resume API error:", {
            error: error instanceof Error ? error.message : String(error),
            duration: `${duration.toFixed(2)}ms`,
          })
          const message = error instanceof Error ? error.message : "导出失败";
          return new Response(
            JSON.stringify({ success: false, error: message }),
            { status: 500, headers: { "Content-Type": "application/json" } }
          );
        }
      },
    },
  },
});

function stripHtml(html: string): string {
  if (!html) return "";
  let text = html;
  text = text.replace(/<br\s*\/?>/gi, "\n");
  text = text.replace(/<\/li>/gi, "\n");
  text = text.replace(/<li[^>]*>/gi, "• ");
  text = text.replace(/<\/p>/gi, "\n");
  text = text.replace(/<p[^>]*>/gi, "");
  text = text.replace(/<\/?ul[^>]*>/gi, "");
  text = text.replace(/<\/?ol[^>]*>/gi, "");
  text = text.replace(/<\/?div[^>]*>/gi, "");
  text = text.replace(/<[^>]+>/g, "");
  text = text.replace(/&nbsp;/g, " ");
  text = text.replace(/&lt;/g, "<");
  text = text.replace(/&gt;/g, ">");
  text = text.replace(/&amp;/g, "&");
  text = text.replace(/\n{3,}/g, "\n\n");
  text = text.trim();
  return text;
}

function parseDescriptionToListItems(description: string): string[] {
  if (!description) return [];
  const text = stripHtml(description);
  const lines = text.split("\n").filter((line) => line.trim());
  return lines.map((line) => line.replace(/^[•\-\*]\s*/, "").trim()).filter(Boolean);
}

async function createResumeDocument(resumeData: ResumeData): Promise<Document> {
  const { basic, education, experience, projects, skillContent, menuSections } = resumeData;
  const children: Paragraph[] = [];

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: basic.name || "姓名",
          bold: true,
          size: 48,
        }),
      ],
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
    })
  );

  const contactInfo: TextRun[] = [];
  if (basic.title) {
    contactInfo.push(
      new TextRun({ text: basic.title, size: 24, color: "666666" })
    );
  }
  if (basic.phone) {
    if (contactInfo.length > 0) contactInfo.push(new TextRun({ text: " | ", size: 24, color: "666666" }));
    contactInfo.push(new TextRun({ text: basic.phone, size: 24, color: "666666" }));
  }
  if (basic.email) {
    if (contactInfo.length > 0) contactInfo.push(new TextRun({ text: " | ", size: 24, color: "666666" }));
    contactInfo.push(
      new TextRun({
        text: basic.email,
        style: "Hyperlink",
        size: 24,
        color: "0066CC",
      })
    );
  }
  if (basic.location) {
    if (contactInfo.length > 0) contactInfo.push(new TextRun({ text: " | ", size: 24, color: "666666" }));
    contactInfo.push(new TextRun({ text: basic.location, size: 24, color: "666666" }));
  }

  if (contactInfo.length > 0) {
    children.push(
      new Paragraph({
        children: contactInfo,
        alignment: AlignmentType.CENTER,
        spacing: { after: 300 },
      })
    );
  }

  if (basic.customFields && basic.customFields.length > 0) {
    const customInfo: TextRun[] = [];
    basic.customFields.forEach((field, index) => {
      if (field.value) {
        if (index > 0) customInfo.push(new TextRun({ text: " | ", size: 22, color: "666666" }));
        customInfo.push(new TextRun({ text: `${field.label}: ${field.value}`, size: 22, color: "666666" }));
      }
    });
    if (customInfo.length > 0) {
      children.push(
        new Paragraph({
          children: customInfo,
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
        })
      );
    }
  }

  children.push(createHorizontalLine());

  const enabledSections = (menuSections || [])
    .filter((s) => s.enabled)
    .sort((a, b) => a.order - b.order);

  for (const section of enabledSections) {
    switch (section.id) {
      case "skills":
        if (skillContent) {
          children.push(createSectionTitle("专业技能"));
          const skillItems = parseDescriptionToListItems(skillContent);
          skillItems.forEach((item) => {
            children.push(createBulletItem(item));
          });
          children.push(createSpacing());
        }
        break;
      case "experience":
        if (experience && experience.length > 0) {
          children.push(createSectionTitle("工作经历"));
          experience.forEach((exp) => {
            if (exp.visible !== false) {
              children.push(
                createSubHeader(`${exp.company} - ${exp.position}`, exp.date)
              );
              const details = parseDescriptionToListItems(exp.details);
              details.forEach((item) => {
                children.push(createBulletItem(item));
              });
              children.push(createSpacing());
            }
          });
        }
        break;
      case "projects":
        if (projects && projects.length > 0) {
          children.push(createSectionTitle("项目经历"));
          projects.forEach((project) => {
            if (project.visible !== false) {
              children.push(
                createSubHeader(`${project.name} - ${project.role}`, project.date)
              );
              const descriptions = parseDescriptionToListItems(project.description);
              descriptions.forEach((item) => {
                children.push(createBulletItem(item));
              });
              children.push(createSpacing());
            }
          });
        }
        break;
      case "education":
        if (education && education.length > 0) {
          children.push(createSectionTitle("教育经历"));
          education.forEach((edu) => {
            if (edu.visible !== false) {
              const degreeText = edu.degree ? ` - ${edu.degree}` : "";
              children.push(
                createSubHeader(
                  `${edu.school}${degreeText} - ${edu.major}`,
                  `${edu.startDate} ~ ${edu.endDate}`
                )
              );
              if (edu.gpa) {
                children.push(createBulletItem(`GPA: ${edu.gpa}`));
              }
              if (edu.description) {
                const details = parseDescriptionToListItems(edu.description);
                details.forEach((item) => {
                  children.push(createBulletItem(item));
                });
              }
              children.push(createSpacing());
            }
          });
        }
        break;
    }
  }

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertInchesToTwip(0.75),
              right: convertInchesToTwip(0.75),
              bottom: convertInchesToTwip(0.75),
              left: convertInchesToTwip(0.75),
            },
          },
        },
        children,
      },
    ],
    numbering: {
      config: [
        {
          reference: "bullet-list",
          levels: [
            {
              level: 0,
              format: LevelFormat.BULLET,
              text: "•",
              style: {
                paragraph: {
                  indent: {
                    left: convertInchesToTwip(0.25),
                    hanging: convertInchesToTwip(0.25),
                  },
                },
              },
            },
          ],
        },
      ],
    },
  });
}

function createSectionTitle(text: string): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: true,
        size: 28,
        color: "1F4E79",
      }),
    ],
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 200, after: 100 },
    border: {
      bottom: {
        color: "1F4E79",
        space: 1,
        style: BorderStyle.SINGLE,
        size: 12,
      },
    },
  });
}

function createSubHeader(title: string, date?: string): Paragraph {
  const children: TextRun[] = [
    new TextRun({
      text: title,
      bold: true,
      size: 24,
    }),
  ];
  if (date) {
    children.push(
      new TextRun({
        text: `  (${date})`,
        size: 22,
        color: "666666",
        italics: true,
      })
    );
  }
  return new Paragraph({
    children,
    spacing: { before: 150, after: 50 },
  });
}

function createBulletItem(text: string): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        size: 22,
      }),
    ],
    spacing: { after: 50 },
    indent: { left: convertInchesToTwip(0.25) },
    bullet: { level: 0 },
  });
}

function createSpacing(): Paragraph {
  return new Paragraph({
    children: [],
    spacing: { after: 100 },
  });
}

function createHorizontalLine(): Paragraph {
  return new Paragraph({
    border: {
      bottom: {
        color: "CCCCCC",
        space: 1,
        style: BorderStyle.SINGLE,
        size: 6,
      },
    },
    spacing: { after: 200 },
  });
}
