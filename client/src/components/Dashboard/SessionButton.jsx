import React from 'react';

const SessionButton = ({ session }) => {
    const handleClick = () => {
        // Open session details in a new tab
        window.open(`/session/${session.id}`, '_blank');
    };

    return (
        <button
            className="session-btn w-100"
            onClick={handleClick}
            title={`View ${session.full_name} session details`}
        >
            {session.name}
            {session.student_count > 0 && (
                <span className="d-block mt-1" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {session.student_count} students
                </span>
            )}
        </button>
    );
};

export default SessionButton;
