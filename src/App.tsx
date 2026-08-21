import { useEffect, useRef, useState } from 'react';
import { completableLessonCount, getLesson, lessonsInOrder } from './course';
import { isLessonCompleted, isLessonUnlocked, isVariantActive } from './store/selectors';
import { feedbackForStep, useCourseStore } from './store/courseStore';
import { hashCode } from './lib/hash';
import { defaultRunner } from './engine/runner';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { TaskPanel } from './components/TaskPanel';
import { PracticePanel } from './components/PracticePanel';
import { CatalogDrawer } from './components/CatalogDrawer';
import { ComingSoon } from './components/ComingSoon';
import { LearningSummary } from './components/LearningSummary';
import { WelcomeOverlay } from './components/WelcomeOverlay';

export default function App() {
  const currentLessonId = useCourseStore((s) => s.currentLessonId);
  const currentStepIndex = useCourseStore((s) => s.currentStepIndex);
  const codeByStep = useCourseStore((s) => s.codeByStep);
  const passedSteps = useCourseStore((s) => s.passedSteps);
  const everValidated = useCourseStore((s) => s.everValidated);
  const revealedHints = useCourseStore((s) => s.revealedHints);
  const runsByStep = useCourseStore((s) => s.runsByStep);
  const inputsByStep = useCourseStore((s) => s.inputsByStep);
  const runnerStatus = useCourseStore((s) => s.runnerStatus);
  const running = useCourseStore((s) => s.running);
  const runFeedback = useCourseStore((s) => s.runFeedback);
  const drawerOpen = useCourseStore((s) => s.drawerOpen);

  const setCurrentLesson = useCourseStore((s) => s.setCurrentLesson);
  const setCurrentStep = useCourseStore((s) => s.setCurrentStep);
  const setCode = useCourseStore((s) => s.setCode);
  const setInputs = useCourseStore((s) => s.setInputs);
  const runCurrent = useCourseStore((s) => s.runCurrent);
  const resetCurrent = useCourseStore((s) => s.resetCurrent);
  const revealHint = useCourseStore((s) => s.revealHint);
  const openDrawer = useCourseStore((s) => s.openDrawer);
  const closeDrawer = useCourseStore((s) => s.closeDrawer);
  const goNextStep = useCourseStore((s) => s.goNextStep);
  const goNextLesson = useCourseStore((s) => s.goNextLesson);

  // 把执行器状态同步进 store（loading/ready/running 等）
  useEffect(() => defaultRunner.onStatusChange((s) => useCourseStore.getState().setRunnerStatus(s)), []);

  // 一次运行结束：把「运行结果」区域滚入视野（综合项目完成卡无需滚动即可看到）
  const wasRunningRef = useRef(false);
  useEffect(() => {
    if (wasRunningRef.current && !running) {
      document.querySelector<HTMLElement>('.output-panel')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    wasRunningRef.current = running;
  }, [running]);

  // 学习总结抽屉状态（组件级，不持久化）
  const [summaryOpen, setSummaryOpen] = useState(false);
  const openSummary = () => setSummaryOpen(true);
  const closeSummary = () => setSummaryOpen(false);

  // 欢迎层：首次进入（未关闭过）自动显示；关闭后不再自动出现
  const welcomeDismissed = useCourseStore((s) => s.welcomeDismissed);
  const dismissWelcome = useCourseStore((s) => s.dismissWelcome);
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  useEffect(() => {
    if (!welcomeDismissed) setWelcomeOpen(true);
  }, [welcomeDismissed]);
  const hasProgress = Object.keys(everValidated).length > 0;
  const startLearning = () => {
    if (!hasProgress) setCurrentLesson('lesson-1');
    dismissWelcome();
    setWelcomeOpen(false);
  };

  const lesson = getLesson(currentLessonId);
  const ordered = lessonsInOrder();
  const totalCompletable = completableLessonCount();
  const completedCount = ordered.filter(({ lessonId }) => {
    const l = getLesson(lessonId);
    return l ? isLessonCompleted(l, everValidated) : false;
  }).length;

  let nextLessonLabel: string | undefined;
  const idx = ordered.findIndex((x) => x.lessonId === currentLessonId);
  if (idx >= 0 && idx + 1 < ordered.length) {
    const nxt = getLesson(ordered[idx + 1].lessonId);
    if (!nxt?.comingSoon) {
      nextLessonLabel = nxt ? `下一课：${nxt.title}` : undefined;
    }
  }
  const nextLessonAvailable = !!nextLessonLabel && !!lesson && isLessonCompleted(lesson, everValidated);

  const currentStep = lesson && !lesson.comingSoon ? lesson.steps[currentStepIndex] : undefined;
  const runState = currentStep ? runsByStep[currentStep.id] ?? null : null;
  const variantActive = currentStep ? isVariantActive(currentStep, revealedHints[currentStep.id] ?? 0) : false;
  // 当前步骤反馈：运行中显示 running，否则按"当前代码+输入 vs 运行快照"派生
  // （刷新/切换后自动与快照一致：一致恢复结果、不一致为 dirty）
  const feedback = running
    ? 'running'
    : currentStep
      ? feedbackForStep(useCourseStore.getState(), currentStep.id)
      : runFeedback;
  // 每步"代码自上次运行后被修改"标记（用于步骤胶囊的"待验证"提示）
  const dirtySteps: Record<string, boolean> = {};
  for (const [stepId, code] of Object.entries(codeByStep)) {
    const run = runsByStep[stepId];
    dirtySteps[stepId] = !!run && run.submittedCodeHash !== hashCode(code ?? '');
  }
  // 完成总结：按当前通过的题目（原题 / 变式）生成，来自课程数据而非通用硬编码
  const summary = currentStep?.successSummary
    ? variantActive && runState?.passed
      ? currentStep.successSummary.variant
      : !variantActive && runState?.passed
        ? currentStep.successSummary.original
        : undefined
    : undefined;
  const summaryNote = currentStep && variantActive && runState?.passed ? currentStep.successSummary?.variantNote : undefined;

  return (
    <div className="app">
      <Header completedLessons={completedCount} totalLessons={totalCompletable} onOpenCatalog={openDrawer} onOpenSummary={openSummary} />

      <div className="app-main">
        <Sidebar
          currentLessonId={currentLessonId}
          everValidated={everValidated}
          onSelectLesson={setCurrentLesson}
          onOpenCatalog={openDrawer}
        />

        {lesson?.comingSoon || !lesson ? (
          <ComingSoon lesson={lesson} onOpenCatalog={openDrawer} />
        ) : (
          <>
            <TaskPanel
              lesson={lesson}
              step={lesson.steps[currentStepIndex]}
              stepIndex={currentStepIndex}
              passedSteps={passedSteps}
              everValidated={everValidated}
              revealedHints={revealedHints}
              dirtySteps={dirtySteps}
              onSelectStep={setCurrentStep}
              onRevealHint={revealHint}
            />
            <PracticePanel
              step={lesson.steps[currentStepIndex]}
              code={codeByStep[lesson.steps[currentStepIndex].id] ?? lesson.steps[currentStepIndex].starterCode}
              runnerStatus={runnerStatus}
              running={running}
              feedback={feedback}
              result={runState?.result ?? null}
              outcome={runState?.outcome ?? null}
              isLastStep={currentStepIndex === lesson.steps.length - 1}
              lessonCompleted={isLessonCompleted(lesson, everValidated)}
              everPassed={!!everValidated[lesson.steps[currentStepIndex].id]}
              isProject={!!lesson.isProject}
              completionPage={lesson.completionPage}
              nextLessonLabel={nextLessonLabel}
              nextLessonAvailable={nextLessonAvailable}
              completionSummary={summary}
              completionSummaryNote={summaryNote}
              inputValues={inputsByStep[lesson.steps[currentStepIndex].id] ?? []}
              onInputsChange={(v) => setInputs(lesson.steps[currentStepIndex].id, v)}
              onCodeChange={(code) => setCode(lesson.steps[currentStepIndex].id, code)}
              onRun={runCurrent}
              onReset={resetCurrent}
              onNextStep={goNextStep}
              onNextLesson={goNextLesson}
              onOpenSummary={openSummary}
            />
          </>
        )}
      </div>

      <CatalogDrawer
        open={drawerOpen}
        currentLessonId={currentLessonId}
        everValidated={everValidated}
        onSelectLesson={(id) => {
          if (isLessonUnlocked(id, everValidated)) setCurrentLesson(id);
        }}
        onClose={closeDrawer}
      />

      <LearningSummary
        open={summaryOpen}
        everValidated={everValidated}
        currentLessonId={currentLessonId}
        onSelectLesson={(id) => {
          if (isLessonUnlocked(id, everValidated)) setCurrentLesson(id);
        }}
        onClose={closeSummary}
        onReopenWelcome={() => {
          setWelcomeOpen(true);
        }}
        onReset={() => {
          useCourseStore.getState().resetTrialProgress();
          setSummaryOpen(false);
        }}
      />

      <WelcomeOverlay
        open={welcomeOpen}
        hasProgress={hasProgress}
        lastLessonTitle={lesson?.title}
        onStart={startLearning}
        onSecondary={startLearning}
        onClose={() => {
          dismissWelcome();
          setWelcomeOpen(false);
        }}
      />
    </div>
  );
}
