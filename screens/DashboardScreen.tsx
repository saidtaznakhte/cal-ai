

import React, { useState, useMemo } from 'react';
import { Page, MealType, Meal } from '../types';
import { BellIcon, PlusIcon, ChevronLeftIcon, ChevronRightIcon, ChefHatIcon } from '../components/Icons';
import { toYYYYMMDD, formatDate, isToday, isYesterday } from '../utils/dateUtils';
import { useAppContext } from '../contexts/AppContext';
import ConcentricProgress from '../components/ConcentricProgress';
import WaterIntakePod from '../components/WaterIntakePod';
import DateSelector from '../components/DateSelector';

const mealIcons: Record<MealType, string> = {
    [MealType.Breakfast]: '🥞',
    [MealType.Lunch]: '🥗',
    [MealType.Dinner]: '🍲',
    [MealType.Snacks]: '🍎',
};

const MacroKey: React.FC<{ label: string; value: number; goal: number; color: string; }> = ({ label, value, goal, color }) => (
    <div className="flex items-center space-x-2">
        <span className={`w-3 h-3 rounded-sm ${color}`}></span>
        <div>
            <span className="text-sm font-semibold text-text-main dark:text-dark-text-main">{label}</span>
            <p className="text-xs text-text-light dark:text-dark-text-light">{Math.round(value)} / {goal}g</p>
        </div>
    </div>
);

const MealSummaryCard: React.FC<{
  mealType: MealType;
  meals: (Meal & { originalIndex: number })[];
  onMealClick: (index: number) => void;
}> = ({ mealType, meals, onMealClick }) => {
    const totalCalories = meals.reduce((sum, meal) => sum + meal.calories, 0);
    if (meals.length === 0) return null;

    return (
        <div className="bg-card dark:bg-dark-card p-4 rounded-xl shadow-sm dark:border dark:border-dark-border">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center">
                    <span className="text-2xl mr-3">{mealIcons[mealType]}</span>
                    <h3 className="text-lg font-semibold text-text-main dark:text-dark-text-main">{mealType}</h3>
                </div>
                <span className="font-semibold text-text-main dark:text-dark-text-main">{totalCalories} cal</span>
            </div>
            <div className="space-y-2">
                {meals.map((meal) => (
                    <button
                        key={meal.originalIndex}
                        onClick={() => onMealClick(meal.originalIndex)}
                        className="flex justify-between text-sm w-full text-left p-1 -m-1 rounded hover:bg-light-gray dark:hover:bg-dark-border"
                    >
                        <p className="text-text-light dark:text-dark-text-light">{meal.name}</p>
                        <p className="text-text-main dark:text-dark-text-main font-medium">{meal.calories} cal</p>
                    </button>
                ))}
            </div>
        </div>
    );
};


const DashboardScreen: React.FC = () => {
    const {
      navigateTo,
      loggedMeals,
      profile,
      theme,
      macroGoals,
      waterIntakeHistory,
      waterGoal,
      handleWaterIntakeUpdate,
      viewMealDetail
    } = useAppContext();

    const [selectedDate, setSelectedDate] = useState(new Date());
    const [touchStartX, setTouchStartX] = useState(0);
    const [touchDeltaX, setTouchDeltaX] = useState(0);
    const [isSwiping, setIsSwiping] = useState(false);

    const dateString = toYYYYMMDD(selectedDate);
    const waterIntake = waterIntakeHistory[dateString] || 0;

    const { mealsForDay, summary } = useMemo(() => {
        const meals = loggedMeals
            .map((meal, originalIndex) => ({ ...meal, originalIndex }))
            .filter(meal => meal.date === dateString);
        
        const summary = meals.reduce((acc, meal) => {
            acc.calories += meal.calories;
            acc.protein += meal.protein;
            acc.carbs += meal.carbs;
            acc.fats += meal.fats;
            return acc;
        }, { calories: 0, protein: 0, carbs: 0, fats: 0 });
        
        return { mealsForDay: meals, summary };
    }, [selectedDate, loggedMeals]);
    
    const calorieGoal = useMemo(() => (macroGoals.protein * 4) + (macroGoals.carbs * 4) + (macroGoals.fats * 9), [macroGoals]);

    const mealsByType = useMemo(() => {
      return mealsForDay.reduce((acc, meal) => {
        (acc[meal.type] = acc[meal.type] || []).push(meal);
        return acc;
      }, {} as Record<MealType, (Meal & { originalIndex: number })[]>);
    }, [mealsForDay]);

    const dateSubtext = useMemo(() => {
        if (isToday(selectedDate)) {
            return `Today, ${formatDate(selectedDate, { month: 'long', day: 'numeric' })}`;
        }
        if (isYesterday(selectedDate)) {
            return `Yesterday, ${formatDate(selectedDate, { month: 'long', day: 'numeric' })}`;
        }
        return formatDate(selectedDate, { weekday: 'long', month: 'long', day: 'numeric' });
    }, [selectedDate]);
    
    const changeDay = (offset: number) => {
        setSelectedDate(prev => {
            const newDate = new Date(prev);
            newDate.setDate(newDate.getDate() + offset);
            return newDate;
        });
    };

    const handleTouchStart = (e: React.TouchEvent) => {
        setTouchStartX(e.touches[0].clientX);
        setIsSwiping(true);
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        if (touchStartX === 0) return;
        const currentX = e.touches[0].clientX;
        setTouchDeltaX(currentX - touchStartX);
    };

    const handleTouchEnd = () => {
        const swipeThreshold = 50; // pixels
        if (Math.abs(touchDeltaX) > swipeThreshold) {
            if (touchDeltaX > 0) {
                // Swipe Right (previous day)
                changeDay(-1);
            } else {
                // Swipe Left (next day)
                changeDay(1);
            }
        }
        
        setTouchStartX(0);
        setTouchDeltaX(0);
        setIsSwiping(false);
    };


  return (
    <div className="bg-background dark:bg-dark-background min-h-full overflow-x-hidden">
      <header className="p-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text-main dark:text-dark-text-main">Hello, {profile.name}!</h1>
          <p className="text-text-light dark:text-dark-text-light">{dateSubtext}</p>
        </div>
        <button className="relative p-2">
          <BellIcon className="w-6 h-6 text-text-light dark:text-dark-text-light" />
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-secondary rounded-full border-2 border-background dark:border-dark-background"></span>
        </button>
      </header>
      
      <div className="p-4">
          <div className="flex justify-between items-center mb-4">
              <button onClick={() => changeDay(-1)} className="p-2 rounded-full hover:bg-white dark:hover:bg-dark-card" aria-label="Previous day">
                  <ChevronLeftIcon className="w-5 h-5 text-text-main dark:text-dark-text-main" />
              </button>
              <h3 className="font-bold text-lg text-text-main dark:text-dark-text-main" aria-live="polite">
                  {formatDate(selectedDate, { month: 'long', year: 'numeric' })}
              </h3>
              <button onClick={() => changeDay(1)} className="p-2 rounded-full hover:bg-white dark:hover:bg-dark-card" aria-label="Next day">
                  <ChevronRightIcon className="w-5 h-5 text-text-main dark:text-dark-text-main" />
              </button>
          </div>
          <DateSelector selectedDate={selectedDate} onDateChange={setSelectedDate} />
      </div>
      
      <div 
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
            transform: `translateX(${touchDeltaX}px)`,
            transition: isSwiping ? 'none' : 'transform 0.3s ease-out',
        }}
      >
        <div className="p-4 space-y-6">
            <div className="bg-card dark:bg-dark-card rounded-2xl p-6 flex flex-col items-center shadow-sm dark:border dark:border-dark-border">
                <ConcentricProgress 
                    calories={{ value: summary.calories, goal: calorieGoal }}
                    protein={{ value: summary.protein, goal: macroGoals.protein }}
                    carbs={{ value: summary.carbs, goal: macroGoals.carbs }}
                    fats={{ value: summary.fats, goal: macroGoals.fats }}
                />
                <div className="w-full flex justify-around mt-6 pt-4 border-t border-light-gray dark:border-dark-border">
                    <MacroKey label="Protein" value={summary.protein} goal={macroGoals.protein} color="bg-protein" />
                    <MacroKey label="Carbs" value={summary.carbs} goal={macroGoals.carbs} color="bg-carbs" />
                    <MacroKey label="Fats" value={summary.fats} goal={macroGoals.fats} color="bg-fats" />
                </div>
            </div>
                    
            <WaterIntakePod 
            currentIntake={waterIntake}
            goal={waterGoal}
            onAddWater={(amount) => handleWaterIntakeUpdate(dateString, waterIntake + amount)}
            />
            
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-text-main dark:text-dark-text-main">
                    Logged Meals
                </h2>

                {mealsForDay.length > 0 ? (
                    <div className="space-y-4">
                        <MealSummaryCard mealType={MealType.Breakfast} meals={mealsByType[MealType.Breakfast] || []} onMealClick={viewMealDetail} />
                        <MealSummaryCard mealType={MealType.Lunch} meals={mealsByType[MealType.Lunch] || []} onMealClick={viewMealDetail} />
                        <MealSummaryCard mealType={MealType.Dinner} meals={mealsByType[MealType.Dinner] || []} onMealClick={viewMealDetail} />
                        <MealSummaryCard mealType={MealType.Snacks} meals={mealsByType[MealType.Snacks] || []} onMealClick={viewMealDetail} />
                    </div>
                ) : (
                    <div className="text-center py-12 px-4 bg-card dark:bg-dark-card rounded-2xl shadow-sm">
                        <ChefHatIcon className="w-12 h-12 mx-auto text-medium-gray dark:text-dark-gray mb-4" />
                        <p className="font-semibold text-text-main dark:text-dark-text-main mb-1">Nothing Logged Yet</p>
                        <p className="text-text-light dark:text-dark-text-light mb-4 text-sm">Tap the plus button to add your first meal of the day.</p>
                    </div>
                )}
            </div>
        </div>
      </div>
       <button
          onClick={() => navigateTo(Page.LogMeal)}
          className="fixed bottom-24 right-6 w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
          aria-label="Log Meal"
      >
          <PlusIcon className="w-8 h-8" />
      </button>
    </div>
  );
};

export default DashboardScreen;