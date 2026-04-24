import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useRestaurantDetail from '../../../hooks/useRestaurantDetail';
import useMenu from '../../../hooks/useMenu';
import MenuSection from '../components/MenuSection';
import FloatingCartBar from '../../../components/shared/FloatingCartBar';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import Badge from '../../../components/shared/Badge';
import api from '../../../utils/api';

const RestaurantDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [dietaryFilter, setDietaryFilter] = useState('All');
  const [startingGroupOrder, setStartingGroupOrder] = useState(false);
  
  const { restaurant, loading: restLoading, error: restError } = useRestaurantDetail(id);
  const { menuByCategory, loading: menuLoading } = useMenu(id, dietaryFilter);

  const handleStartGroupOrder = async () => {
    setStartingGroupOrder(true);
    try {
      const res = await api.post('/customer/group-cart/create', { restaurantId: id });
      if (res.data.success) {
        navigate(`/group-order/${res.data.token}`);
      }
    } catch (err) {
      alert('Failed to start group order');
    } finally {
      setStartingGroupOrder(false);
    }
  };

  if (restLoading) {
    return <div className="max-w-7xl mx-auto px-4 py-8"><SkeletonCard /></div>;
  }

  if (restError || !restaurant) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Restaurant Not Found</h2>
        <p className="text-gray-500 mb-6">{restError || "We couldn't find the restaurant you're looking for."}</p>
        <button onClick={() => navigate('/restaurants')} className="px-6 py-2 bg-brand-primary text-white rounded-lg">Browse Restaurants</button>
      </div>
    );
  }

  return (
    <div className="relative pb-16">
      {/* SECTION A - Hero Banner */}
      <div className="relative h-64 md:h-80 lg:h-96 w-full">
        <img 
          src={restaurant.coverImage} 
          alt={restaurant.name} 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
        
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto text-white">
          <div className="flex flex-wrap gap-2 mb-3">
            <span className="bg-brand-primary text-white text-xs font-bold px-2.5 py-1 rounded-md shadow-sm uppercase tracking-wider">
              Offline Prices
            </span>
            <Badge label={restaurant.isOpen ? 'Open' : 'Closed'} variant={restaurant.isOpen ? 'success' : 'error'} />
            {restaurant.estimatedDeliveryTime && (
              <Badge label={`${restaurant.estimatedDeliveryTime} min`} variant="gray" />
            )}
            {restaurant.hasGreenBadge && (
              <span className="bg-green-100 text-green-800 text-xs font-bold px-2.5 py-1 rounded-md shadow-sm flex items-center gap-1">
                🌿 Eco Certified
              </span>
            )}
          </div>
          
          <h1 className="text-3xl md:text-5xl font-extrabold mb-2 text-white">{restaurant.name}</h1>
          
          <div className="flex flex-wrap items-center gap-4 text-sm md:text-base opacity-90">
            <div className="flex items-center">
               <span className="text-yellow-400 mr-1">★</span> 
               <span className="font-bold">{restaurant.rating.toFixed(1)}</span>
               <span className="ml-1 opacity-75">({restaurant.totalRatings} ratings)</span>
            </div>
            <span className="hidden sm:inline">•</span>
            <div>{restaurant.cuisineTypes.join(', ')}</div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-10">
          
          {/* SECTION B - Chef Profile */}
          {restaurant.chefProfile && restaurant.chefProfile.name && (
            <section className="bg-brand-light rounded-2xl p-5 sm:p-6 border border-orange-100 shadow-sm flex items-start gap-4 sm:gap-6">
              <img 
                src={restaurant.chefProfile.photo || `https://ui-avatars.com/api/?name=${restaurant.chefProfile.name}&background=E8490F&color=fff`} 
                alt={restaurant.chefProfile.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover shadow-sm border-2 border-white shrink-0"
              />
              <div>
                <div className="text-xs font-bold text-brand-dark uppercase tracking-wider mb-1">Meet Your Chef</div>
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight mb-2">{restaurant.chefProfile.name}</h3>
                <p className="text-sm text-gray-700 line-clamp-2 mb-3">{restaurant.chefProfile.bio}</p>
                {restaurant.chefProfile.signatureDish && (
                  <div className="inline-flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-md border border-brand-primary/20 text-xs font-semibold text-gray-800">
                    <span className="text-brand-primary">🍲</span> Signature: {restaurant.chefProfile.signatureDish}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* SECTION C - Kitchen Cam */}
          {restaurant.kitchenCamUrl && (
            <section>
              <div className="flex justify-between items-end mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    {restaurant.isLive ? 'Live Kitchen' : 'Kitchen Preview'}
                  </h3>
                  <p className="text-sm text-gray-500 mt-1">See exactly how your food is being made.</p>
                </div>
                <div className={`px-2.5 py-1 rounded font-bold text-xs flex items-center gap-1.5 shadow-sm ${restaurant.isLive ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-gray-100 text-gray-600 border border-gray-200'}`}>
                  {restaurant.isLive && <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>}
                  {restaurant.isLive ? 'LIVE' : 'PREVIEW'}
                </div>
              </div>
              <div className="w-full aspect-video rounded-xl overflow-hidden shadow-md border border-gray-200 bg-gray-900 relative">
                 <iframe 
                   src={restaurant.kitchenCamUrl} 
                   title="Kitchen Cam"
                   className="absolute inset-0 w-full h-full"
                   allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                   allowFullScreen
                 ></iframe>
              </div>
            </section>
          )}

          {/* SECTION D - Menu */}
          <section>
            {menuLoading ? (
               <div className="py-12 flex justify-center"><div className="w-8 h-8 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div></div>
            ) : (
              <MenuSection 
                menuByCategory={menuByCategory} 
                restaurantId={restaurant._id} 
                restaurantName={restaurant.name}
                activeDietary={dietaryFilter}
                onDietaryChange={setDietaryFilter}
              />
            )}
          </section>

        </div>

        {/* Sidebar */}
        <div className="lg:col-span-1 space-y-6 hidden lg:block">
           <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-24">
             <button 
               onClick={handleStartGroupOrder}
               disabled={startingGroupOrder}
               className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold py-3 px-4 rounded-xl mb-6 shadow-md hover:shadow-lg transition-all flex justify-center items-center gap-2"
             >
               {startingGroupOrder ? 'Starting...' : <><span>🍕</span> Start Group Order</>}
             </button>

             <h3 className="text-lg font-bold text-gray-900 mb-4">About Restaurant</h3>
             <p className="text-gray-600 text-sm mb-6 leading-relaxed">
               {restaurant.description}
             </p>
             
             <div className="space-y-4">
               <div>
                 <div className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Opening Hours</div>
                 <div className="text-gray-900 font-medium">
                   {restaurant.openingHours?.open} - {restaurant.openingHours?.close}
                 </div>
               </div>
               
               <div>
                 <div className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Location</div>
                 <div className="text-gray-900 font-medium text-sm leading-relaxed">
                   {restaurant.address?.street},<br/>
                   {restaurant.address?.city}, {restaurant.address?.state} {restaurant.address?.pincode}
                 </div>
               </div>

               {restaurant.carbonScore && (
                 <div>
                   <div className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Carbon Score</div>
                   <div className="flex items-center gap-2">
                     <div className="w-full bg-gray-200 rounded-full h-2">
                       <div className="bg-green-500 h-2 rounded-full" style={{ width: `${restaurant.carbonScore}%` }}></div>
                     </div>
                     <span className="text-sm font-bold text-green-700">{restaurant.carbonScore}/100</span>
                   </div>
                 </div>
               )}
             </div>
           </div>
        </div>
      </div>

      <FloatingCartBar />
    </div>
  );
};

export default RestaurantDetailPage;
