// components/FeatureCard.js
const FeatureCard = ({ title, description, icon }) => {
    return (
      <div className="w-full sm:w-1/2 md:w-1/3 lg:w-1/4 p-4">
        <div className="bg-white p-6 rounded-lg shadow-lg">
          <div className="flex items-center justify-center mb-4">{icon}</div>
          <h3 className="text-xl md:text-2xl lg:text-3xl font-semibold mb-2 text-gray-800">{title}</h3>
          <p className="text-gray-700">{description}</p>
        </div>
      </div>
    );
  };
  
  export default FeatureCard;
  