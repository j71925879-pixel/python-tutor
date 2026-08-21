import type { Course } from './types';
import { lesson1 } from './lesson1';
import { lesson2 } from './lesson2';
import { lesson3 } from './lesson3';
import { lesson4 } from './lesson4';
import { lesson5 } from './lesson5';
import { lesson6 } from './lesson6';
import { lesson7 } from './lesson7';
import { lesson8 } from './lesson8';

/**
 * 课程注册表。
 * 第一章「从代码到计算」：第 1、2 课；
 * 第二章「让程序和你互动」：第 3、4 课；
 * 第三章「让程序处理一组数据」：第 5、6 课；
 * 第四章「组织可以重复使用的代码」：第 7 课；
 * 第五章「综合项目」：第 8 课（购物预算助手）。
 */
export const course: Course = {
  id: 'course-1',
  title: 'Python 入门',
  chapters: [
    { id: 'chapter-1', title: '第一章 · 从代码到计算', lessonIds: ['lesson-1', 'lesson-2'] },
    { id: 'chapter-2', title: '第二章 · 让程序和你互动', lessonIds: ['lesson-3', 'lesson-4'] },
    { id: 'chapter-3', title: '第三章 · 让程序处理一组数据', lessonIds: ['lesson-5', 'lesson-6'] },
    { id: 'chapter-4', title: '第四章 · 组织可以重复使用的代码', lessonIds: ['lesson-7'] },
    { id: 'chapter-5', title: '第五章 · 综合项目', lessonIds: ['lesson-8'] },
  ],
  lessons: {
    'lesson-1': lesson1,
    'lesson-2': lesson2,
    'lesson-3': lesson3,
    'lesson-4': lesson4,
    'lesson-5': lesson5,
    'lesson-6': lesson6,
    'lesson-7': lesson7,
    'lesson-8': lesson8,
  },
};

/** 章节顺序列表 */
export const chapterList = course.chapters;

/** 按 id 取课 */
export function getLesson(lessonId: string) {
  return course.lessons[lessonId];
}

/** 可完成的课程（非占位）数量 */
export function completableLessonCount(): number {
  return Object.values(course.lessons).filter((l) => !l.comingSoon).length;
}

/** 章节顺序（扁平化，用于侧栏/抽屉展示） */
export function lessonsInOrder(): { lessonId: string; chapter: (typeof course.chapters)[number] }[] {
  const out: { lessonId: string; chapter: (typeof course.chapters)[number] }[] = [];
  for (const ch of course.chapters) {
    for (const lessonId of ch.lessonIds) {
      out.push({ lessonId, chapter: ch });
    }
  }
  return out;
}
