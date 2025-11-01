
import React from 'react';

interface ConcentricProgressProps {
  calories: { value: number; goal: number };
  protein: { value: number; goal: number };
  carbs: { value: number; goal: number };
  fats: { value: number; goal: number };
}

const ConcentricProgress: React.FC<ConcentricProgressProps> = ({
  calories,
  protein,
  carbs,
  fats,
}) => {
  const calorieProgress = calories.goal > 0 ? (calories.value / calories.goal) * 100 : 0;
  const proteinProgress = protein.goal > 0 ? (protein.value / protein.goal) * 100 : 0;
  const carbsProgress = carbs.goal > 0 ? (carbs.value / carbs.goal) * 100 : 0;
  const fatsProgress = fats.goal > 0 ? (fats.value / fats.goal) * 100 : 0;
  
  const size = 200;
  const center = size / 2;

  const remainingCalories = Math.max(0, Math.round(calories.goal - calories.value));

  const rings = [
      { radius: 89, stroke: 12, progress: fatsProgress, color: 'text-fats' },
      { radius: 73, stroke: 12, progress: carbsProgress, color: 'text-carbs' },
      { radius: 57, stroke: 12, progress: proteinProgress, color: 'text-protein' },
      { radius: 38, stroke: 16, progress: calorieProgress, color: 'text-primary' }
  ];

  return (
    <div className="flex flex-col items-center w-full">
        <div className="text-center mb-4">
            <p className="text-sm text-text-light dark:text-dark-text-light">
                {Math.round(calories.value)} / {Math.round(calories.goal)} kcal
            </p>
             <p className="font-semibold text-text-main dark:text-dark-text-main">
                Remaining: {remainingCalories} kcal
            </p>
        </div>
        <div className="relative" style={{ width: size, height: size }}>
            <svg className="w-full h-full" viewBox={`0 0 ${size} ${size}`}>
                {rings.map((ring, index) => {
                    const circumference = 2 * Math.PI * ring.radius;
                    const offset = circumference * (1 - Math.min(ring.progress, 100) / 100);
                    return (
                        <g key={index}>
                            <circle className="text-light-gray dark:text-dark-border" strokeWidth={ring.stroke} stroke="currentColor" fill="transparent" r={ring.radius} cx={center} cy={center} />
                            <circle 
                                className={ring.color} 
                                strokeWidth={ring.stroke} 
                                strokeDasharray={circumference} 
                                strokeDashoffset={offset}
                                stroke="currentColor" 
                                strokeLinecap="round" 
                                fill="transparent" 
                                r={ring.radius} 
                                cx={center} 
                                cy={center} 
                                transform={`rotate(-90 ${center} ${center})`}
                                style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
                            />
                        </g>
                    )
                })}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-center pointer-events-none">
                <span className="text-4xl font-bold text-text-main dark:text-dark-text-main">{Math.round(calories.value)}</span>
            </div>
      </div>
    </div>
  );
};

export default ConcentricProgress;
