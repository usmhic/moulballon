// components/FeatureSection.js
import { FaFutbol, FaUsers, FaCalendarAlt, FaMapMarkerAlt } from 'react-icons/fa';
import FeatureCard from './FeatureCard';

const FeatureSection = () => {
  return (
    <div id="explore" className="my-12">
      <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-8">Why Choose MoulBallon?</h2>
      <div className="flex flex-wrap justify-center gap-8">
        <FeatureCard
          title="Diverse Sports"
          description="Explore a wide range of sports activities."
          icon={<FaFutbol size={32} />}
        />
        <FeatureCard
          title="Create Groups"
          description="Form and join activity groups with ease."
          icon={<FaUsers size={32} />}
        />
        <FeatureCard
          title="Schedule Matches"
          description="Organize and schedule matches effortlessly."
          icon={<FaCalendarAlt size={32} />}
        />
        <FeatureCard
          title="Rent Pitches"
          description="Book sports facilities for your activities."
          icon={<FaMapMarkerAlt size={32} />}
        />
      </div>
    </div>
  );
};

export default FeatureSection;
