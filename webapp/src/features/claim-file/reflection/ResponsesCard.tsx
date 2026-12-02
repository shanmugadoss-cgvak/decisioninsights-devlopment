import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { ReflectionState } from '@/types/models';
import { RecordItem } from './QuestionList';
import { RQ_CARD_ID } from './ReflectionCard';
import { responsesTitleKey, sentQuestions } from './reflectionRules';
import { RqCard, rqStatusLine } from './RqCard';

/**
 * The answers, read-only (docs/03 §9.5; DI-FR-RQ-19, -20; prototype `updateResponseCard()`,
 * prototype-new.js 2188–2215): "Reflection Question Responses" after the claimant replied
 * online, "Record of Reflection Questions" after a call. Each answer shows who gave it and when.
 */
export function ResponsesCard({ state }: { readonly state: ReflectionState }) {
  const { t } = useTranslation();
  const bodyId = useId();
  const [collapsed, setCollapsed] = useState(false);
  const key = responsesTitleKey(state);
  const answered = state.rounds.flatMap((round) =>
    round.questions
      .filter((question) => question.answer !== null)
      .map((question) => ({ question, sentAt: round.sentAt })),
  );
  const aiCount = [...state.suggested, ...sentQuestions(state)].filter(
    (question) => question.origin === 'ai',
  ).length;

  return (
    <RqCard
      id={RQ_CARD_ID}
      title={t(`claimFile.reflection.responses.${key}.title`)}
      aiCount={aiCount}
      bodyId={bodyId}
      collapsible
      collapsed={collapsed}
      onToggleCollapsed={() => {
        setCollapsed((value) => !value);
      }}
      status={<p className={rqStatusLine}>{t(`claimFile.reflection.responses.${key}.subtitle`)}</p>}
    >
      <ul
        aria-label={t('claimFile.reflection.responses.listLabel')}
        className="m-0 list-none px-4 pt-0.5 pb-2"
      >
        {answered.map(({ question, sentAt }) => (
          <RecordItem key={question.id} question={question} sentAt={sentAt} closed={false} />
        ))}
      </ul>
    </RqCard>
  );
}
