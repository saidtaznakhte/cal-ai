import React from 'react';

interface WaterIntakePodProps {
  currentIntake: number;
  goal: number;
  onAddWater: (amount: number) => void;
  style?: React.CSSProperties;
}

const WaterIntakePod: React.FC<WaterIntakePodProps> = ({ currentIntake, goal, onAddWater, style }) => {
  const percentage = goal > 0 ? Math.min((currentIntake / goal) * 100, 100) : 0;

  // The wave starts at the bottom (100%) and moves up to the top (0%)
  // We add a little extra so it can go "over" 100% visually before capping
  const fillPercentage = 100 - Math.min((currentIntake / goal) * 100, 120);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm dark:border dark:border-gray-700 opacity-0 animate-fade-in" style={style}>
        <h2 className="text-lg font-semibold text-text-main dark:text-gray-100 mb-4">Hydration Pod</h2>
        <div className="flex flex-col items-center">
            <div className="relative w-48 h-48 rounded-full bg-light-gray dark:bg-gray-700/50 overflow-hidden border-4 border-white dark:border-gray-800 shadow-inner">
                {/* The animated wave */}
                <div 
                    className="absolute bottom-0 left-0 w-full h-full transition-transform duration-1000 ease-in-out"
                    style={{ transform: `translateY(${fillPercentage}%)` }}
                >
                    <div className="bg-blue-400 absolute bottom-0 w-[200%] h-full opacity-50">
                        <svg className="w-full h-auto absolute bottom-0" viewBox="0 0 1440 100" preserveAspectRatio="none">
                            <path d="M 0,50 C 360,100 720,0 1080,50 S 1800,100 1440,50 L 1440,100 L 0,100 Z" fill="currentColor"></path>
                        </svg>
                    </div>
                    <div className="bg-blue-500 absolute bottom-0 w-[200%] h-full animate-wave">
                        <svg className="w-full h-auto absolute bottom-0" viewBox="0 0 1440 100" preserveAspectRatio="none">
                            <path d="M 0,50 C 360,0 720,100 1080,50 S 1800,0 1440,50 L 1440,100 L 0,100 Z" fill="currentColor"></path>
                        </svg>
                    </div>
                </div>

                {/* The text overlay */}
                <div className="absolute inset-0 flex flex-col items-center justify-center z-10 text-white pointer-events-none">
                    <span className="text-5xl font-bold drop-shadow-md">{currentIntake}</span>
                    <span className="text-lg text-white/80 drop-shadow-sm">/ {goal} fl oz</span>
                </div>
            </div>
            
            <p className="text-center font-bold text-lg text-blue-500 mt-4">{percentage.toFixed(0)}% Complete</p>

            <div className="flex justify-center space-x-4 mt-4">
                {[8, 12, 16].map(amount => (
                    <button 
                        key={amount}
                        onClick={() => onAddWater(amount)}
                        className="w-16 h-10 bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 font-bold rounded-full text-lg
                                   transition-all duration-300 hover:scale-110 hover:shadow-lg hover:bg-blue-200 dark:hover:bg-blue-900/80
                                   active:scale-100"
                    >
                        +{amount}
                    </button>
                ))}
            </div>
        </div>
    </div>
  );
};

export default WaterIntakePod;
