//The Benefits Eligibility Results List page
//Programs are grouped into Start here, likely, maybe, already have, and probably not

import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { loadSavedAnswers } from '../utils/storage';
import { loadAllPrograms } from '../services/benefits';
import { buildPlan, startingZip } from '../utils/benefitMatching';
import { METHOD_LABELS } from '../data/applyMethods';
import './BenefitsResultsPage.css';

export default function BenefitsResultsPage() {
    const saved = loadSavedAnswers();

    if (!saved) {
        return (
            <main>
                <h1>Your benefits plan</h1>
                <p role="alert">Your questionnaire answers have expired.</p>
                <p><Link to="/benefits-check">Retake the eligibility check</Link></p>
            </main>
        );
    }
    return <Plan answers={saved.answers} incomeAvailable={saved.incomeAvailable} />;
}

function Plan({ answers, incomeAvailable }) {
    const [response, setResponse] = useState(null);

    useEffect(() => {
        let active = true;
        loadAllPrograms()
            .then((programs) => {
                if (active) {
                    setResponse({ programs: programs });
                }
            })
            .catch(() => {
                if (active) {
                    setResponse({ failed: true });
                }
            });
        return () => {
            active = false;
        };
    }, []);

    if (!response) {
        return <main><h1>Your benefits plan</h1><p>Loading...</p></main>;
    }
    if (response.failed) {
        return <main><h1>Your benefits plan</h1><p role="alert">Unable to load benefit programs. Please try again.</p></main>;
    }

    const plan = buildPlan(response.programs, answers);
    const zip = startingZip(answers);
    const query = zip ? '?zip=' + zip : '';
    const count = (plan.start ? 1 : 0) + plan.likely.length + plan.maybe.length;

    let unlocks = [];
    if (plan.start) {
        unlocks = response.programs.filter((program) => program.unlocked_by === plan.start.program.id).map((program) => program.name);
    }

    let summary = 'You may qualify for ' + count + ' programs.';
    if (count === 1) {
        summary = 'You may qualify for 1 program.';
    }
    if (count === 0) {
        summary = 'None of our programs look like a fit from your answers. Rules have exceptions, so you can still look at the list below.';
    }

    return (
        <main className="benefit-plan">
            <h1>Your benefits plan</h1>
            {!incomeAvailable && <p role="alert">Income rules could not load, so these results are general.</p>}
            <p className="benefit-plan-summary">{summary}</p>
            <p>Need food today? <Link to={'/' + query}>Find food banks and meal sites near you</Link></p>

            {plan.start && (
                <section className="benefit-plan-start">
                    <h2>Start here</h2>
                    <PlanCard item={plan.start} query={query} />
                    {unlocks.length > 0 && (
                        <p>Getting {plan.start.program.name} also helps you qualify for {listNames(unlocks)}.</p>
                    )}
                </section>
            )}

            <PlanSection title="You likely qualify" items={plan.likely} query={query} />
            <PlanSection
                title="You might qualify"
                intro="We need more information to be sure. Open a program to see who it is for."
                items={plan.maybe}
                query={query}
            />

            {plan.have.length > 0 && (
                <section>
                    <h2>You already get</h2>
                    <ul>
                        {plan.have.map((item) => (
                            <li key={item.program.id}><Link to={'/benefits/' + item.program.id + query}>{item.program.name}</Link></li>
                        ))}
                    </ul>
                </section>
            )}

            {plan.no.length > 0 && (
                <details className="benefit-plan-no">
                    <summary>Probably not for you ({plan.no.length})</summary>
                    <ul>
                        {plan.no.map((item) => (
                            <li key={item.program.id}>
                                <Link to={'/benefits/' + item.program.id + query}>{item.program.name}</Link>: {item.reasons[0]}
                            </li>
                        ))}
                    </ul>
                </details>
            )}

            <p className="benefit-plan-retake"><Link to="/benefits-check">Change my answers</Link></p>
        </main>
    );
}

function PlanSection({ title, intro, items, query }) {
    if (items.length === 0) {
        return null;
    }
    return (
        <section>
            <h2>{title}</h2>
            {intro && <p>{intro}</p>}
            <ul className="benefit-plan-list">
                {items.map((item) => (
                    <li key={item.program.id}><PlanCard item={item} query={query} /></li>
                ))}
            </ul>
        </section>
    );
}


function PlanCard({ item, query }) {
    const program = item.program;
    const methods = (program.apply_methods || []).map((method) => METHOD_LABELS[method] || method);

    return (
        <Link to={'/benefits/' + program.id + query} className="benefit-plan-card">
            <h3>{program.name}</h3>
            <p>{program.benefit_value || program.description}</p>
            <ul className="benefit-plan-reasons">
                {item.reasons.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
            {methods.length > 0 && <p className="benefit-plan-meta">How to apply: {methods.join(', ')}</p>}
            {program.time_to_apply && <p className="benefit-plan-meta">{program.time_to_apply}</p>}
            {program.apply_window && <p className="benefit-plan-meta">{program.apply_window}</p>}
        </Link>
    );
}

function listNames(names) {
    if (names.length === 1) {
        return names[0];
    }
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
}
